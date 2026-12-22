
import { Op } from 'sequelize';

import {
  Conversation,
  ConversationMember,
  User,
  Message,
} from '../models/index.js';

// 1. GET ALL USER CONVERSATIONS
export async function listConversations(req, res, next) {
  try {
    const memberships = await ConversationMember.findAll({
      where: {
        UserId: req.user.id,
      },
      include: [
        {
          model: Conversation,
          include: [
            {
              model: User,
              attributes: ['id', 'name', 'username', 'avatarUrl'],
              through: {
                attributes: ['role'],
              },
            },
            {
              model: Message,
              limit: 1,
              separate: true,
              order: [['createdAt', 'DESC']],
              include: [
                {
                  model: User,
                  as: 'sender',
                  attributes: ['id', 'name'],
                },
              ],
            },
          ],
        },
      ],
      order: [['updatedAt', 'DESC']],
    });

    res.json({
      conversations: memberships.map((membership) => ({
        ...membership.Conversation.toJSON(),
        membership: membership.toJSON(),
      })),
    });
  } catch (error) {
    next(error);
  }
}

// 2. CREATE OR GET DIRECT CONVERSATION
export async function createDirectConversation(req, res, next) {
  try {
    const { userId } = req.body;

    if (!userId || userId === req.user.id) {
      return res.status(400).json({
        message: 'Provide another user ID.',
      });
    }

    const otherUser = await User.findByPk(userId);

    if (!otherUser) {
      return res.status(404).json({
        message: 'User not found.',
      });
    }

    // Find existing direct conversations between both users
    const candidateMemberships = await ConversationMember.findAll({
      where: {
        UserId: {
          [Op.in]: [req.user.id, userId],
        },
      },
      include: [
        {
          model: Conversation,
          where: {
            type: 'direct',
          },
        },
      ],
    });

    const counts = new Map();

    for (const membership of candidateMemberships) {
      const currentCount = counts.get(membership.ConversationId) || 0;

      counts.set(
        membership.ConversationId,
        currentCount + 1
      );
    }

    const existingId = [...counts.entries()].find(
      ([, count]) => count === 2
    )?.[0];

    // Return the existing conversation if found
    if (existingId) {
      const existingConversation = await Conversation.findByPk(
        existingId,
        {
          include: [
            {
              model: User,
              attributes: ['id', 'name', 'username', 'avatarUrl'],
            },
          ],
        }
      );

      return res.json({
        conversation: existingConversation,
        existing: true,
      });
    }

    // Create a new direct conversation
    const conversation = await Conversation.create({
      type: 'direct',
      createdBy: req.user.id,
    });

    // Add both users as members
    await ConversationMember.bulkCreate([
      {
        ConversationId: conversation.id,
        UserId: req.user.id,
        role: 'admin',
      },
      {
        ConversationId: conversation.id,
        UserId: userId,
        role: 'member',
      },
    ]);

    // Return the newly created conversation
    const fullConversation = await Conversation.findByPk(
      conversation.id,
      {
        include: [
          {
            model: User,
            attributes: ['id', 'name', 'username', 'avatarUrl'],
          },
        ],
      }
    );

    res.status(201).json({
      conversation: fullConversation,
    });
  } catch (error) {
    next(error);
  }
}

// 3. CREATE GROUP CONVERSATION
export async function createGroup(req, res, next) {
  try {
    const {
      title,
      description = '',
      memberIds = [],
    } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({
        message: 'Group title is required.',
      });
    }

    const ids = [...new Set([req.user.id, ...memberIds])];

    const users = await User.findAll({
      where: {
        id: {
          [Op.in]: ids,
        },
      },
    });

    if (users.length !== ids.length) {
      return res.status(400).json({
        message: 'One or more members do not exist.',
      });
    }

    const conversation = await Conversation.create({
      type: 'group',
      title: title.trim(),
      description,
      createdBy: req.user.id,
    });

    await ConversationMember.bulkCreate(
      ids.map((id) => ({
        ConversationId: conversation.id,
        UserId: id,
        role: id === req.user.id ? 'admin' : 'member',
      }))
    );

    const fullConversation = await Conversation.findByPk(
      conversation.id,
      {
        include: [
          {
            model: User,
            attributes: ['id', 'name', 'username', 'avatarUrl'],
          },
        ],
      }
    );

    res.status(201).json({
      conversation: fullConversation,
    });
  } catch (error) {
    next(error);
  }
}

// 4. UPDATE CONVERSATION SETTINGS
export async function updateConversationSettings(req, res, next) {
  try {
    const member = await ConversationMember.findOne({
      where: {
        ConversationId: req.params.id,
        UserId: req.user.id,
      },
    });

    if (!member) {
      return res.status(404).json({
        message: 'Conversation not found.',
      });
    }

    if (typeof req.body.isPinned === 'boolean') {
      member.isPinned = req.body.isPinned;
    }

    await member.save();

    res.json({
      membership: member,
    });
  } catch (error) {
    next(error);
  }
}

// 5. ADD MEMBERS TO A GROUP
export async function addGroupMembers(req, res, next) {
  try {
    const conversation = await Conversation.findByPk(
      req.params.id
    );

    if (!conversation || conversation.type !== 'group') {
      return res.status(404).json({
        message: 'Group not found.',
      });
    }

    const admin = await ConversationMember.findOne({
      where: {
        ConversationId: conversation.id,
        UserId: req.user.id,
        role: 'admin',
      },
    });

    if (!admin) {
      return res.status(403).json({
        message: 'Only group admins can add members.',
      });
    }

    const ids = [...new Set(req.body.memberIds || [])]; // for checking duplicates member

    const users = await User.findAll({
      where: {
        id: {
          [Op.in]: ids,
        },
      },
    });

    if (users.length !== ids.length) {
      return res.status(400).json({
        message: 'Invalid member ID.',
      });
    }
// actual creation of members
    for (const id of ids) {
      await ConversationMember.findOrCreate({
        where: {
          ConversationId: conversation.id,
          UserId: id,
        },
      });
    }

    res.status(201).json({
      message: 'Members added.',
    });
  } catch (error) {
    next(error);
  }
}
