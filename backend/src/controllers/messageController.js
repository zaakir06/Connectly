
import { Op } from 'sequelize';

import {
  Conversation,
  ConversationMember,
  Message,
  MessageReceipt,
  MessageDeletion,
  User,
  Notification,
} from '../models/index.js';

async function requireMembership(conversationId, userId) {
  return ConversationMember.findOne({
    where: {
      ConversationId: conversationId,
      UserId: userId,
    },
  });
}

// 1. GET CONVERSATION MESSAGES
export async function listMessages(req, res, next) {
  try {
    const membership = await requireMembership(
      req.params.conversationId,
      req.user.id
    );

    if (!membership) {
      return res.status(403).json({
        message: 'You are not a member of this conversation.',
      });
    }
// for fetching latest 30 message
    const limit = Math.min(
      Math.max(Number(req.query.limit) || 30, 1),
      100
    );

    const where = {
  ConversationId: req.params.conversationId,
};
// retrieve older msg
    if (req.query.before) {
      const beforeDate = new Date(req.query.before);

      if (!Number.isNaN(beforeDate.getTime())) {
        where.createdAt = {
          ...(where.createdAt || {}),
          [Op.lt]: beforeDate,
        };
      }
    }

    const messages = await Message.findAll({
      where,
      limit,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'name', 'username', 'avatarUrl'],
        },
        {
          model: Message,
          as: 'replyTo',
        },
        {
          model: MessageReceipt,
          attributes: ['UserId', 'deliveredAt', 'readAt'],
        },
      ],
    });

    return res.json({
      messages: messages.reverse(),
    });
  } catch (error) {
    return next(error);
  }
}

// 2. SEND TEXT MESSAGE
export async function sendMessage(req, res, next) {
  try {
    const conversationId = req.params.conversationId;

    const membership = await requireMembership(
      conversationId,
      req.user.id
    );

    if (!membership) {
      return res.status(403).json({
        message: 'You are not a member of this conversation.',
      });
    }

    const content = String(req.body.content || '').trim();
    const replyToId = req.body.replyToId || null;

    if (!content) {
      return res.status(400).json({
        message: 'Message content is required.',
      });
    }

    const conversation = await Conversation.findByPk(conversationId);

    if (!conversation) {
      return res.status(404).json({
        message: 'Conversation not found.',
      });
    }

    if (replyToId) {
      const repliedMessage = await Message.findOne({
        where: {
          id: replyToId,
          ConversationId: conversationId,
        },
      });

      if (!repliedMessage) {
        return res.status(400).json({
          message: 'Reply target was not found in this conversation.',
        });
      }
    }

    const message = await Message.create({
      ConversationId: conversationId,
      senderId: req.user.id,
      content,
      type: 'text',
      replyToId,
    });

    await conversation.update({
      lastMessageAt: new Date(),
    });

    const members = await ConversationMember.findAll({
      where: {
        ConversationId: conversationId,
        UserId: {
          [Op.ne]: req.user.id,
        },
      },
    });

    await MessageReceipt.bulkCreate(
      members.map((member) => ({
        MessageId: message.id,
        UserId: member.UserId,
      })),
      {
        ignoreDuplicates: true,
      }
    );

    if (members.length) {
      await Notification.bulkCreate(
        members.map((member) => ({
          UserId: member.UserId,
          type: 'new_message',
          payload: {
            conversationId,
            messageId: message.id,
            senderName: req.user.name,
          },
        }))
      );
    }

    const fullMessage = await Message.findByPk(message.id, {
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'name', 'username', 'avatarUrl'],
        },
        {
          model: MessageReceipt,
          attributes: ['UserId', 'deliveredAt', 'readAt'],
        },
      ],
    });

    req.app
      .get('io')
      ?.to(`conversation:${conversationId}`)
      .emit('message:new', fullMessage);

    return res.status(201).json({
      message: fullMessage,
    });
  } catch (error) {
    return next(error);
  }
}

// 4. MARK CONVERSATION AS READ
export async function markRead(req, res, next) {
  try {
    const conversationId = req.params.conversationId;
    const userId = req.user.id;

    const membership = await requireMembership(
      conversationId,
      userId
    );

    if (!membership) {
      return res.status(403).json({
        message: 'Not a conversation member.',
      });
    }

    const now = new Date();

    const messages = await Message.findAll({
      where: {
        ConversationId: conversationId,
        senderId: {
          [Op.ne]: userId,
        },
        deletedAt: null,
      },
      attributes: ['id', 'senderId'],
    });

    const messageIds = messages.map((message) => message.id);

    let updatedCount = 0;

    if (messageIds.length) {
      const [count] = await MessageReceipt.update(
        {
          readAt: now,
          deliveredAt: now,
        },
        {
          where: {
            UserId: userId,
            MessageId: {
              [Op.in]: messageIds,
            },
            readAt: null,
          },
        }
      );

      updatedCount = count;
    }

    const io = req.app.get('io');

    for (const message of messages) {
      io?.to(`user:${message.senderId}`).emit(
        'message:receipt',
        {
          messageId: message.id,
          conversationId,
          userId,
          readAt: now,
          status: 'read',
        }
      );
    }
    return res.json({
      message: 'Conversation marked as read.',
      updatedCount,
      readAt: now,
    });
  } catch (error) {
    return next(error);
  }
}
function errorMessage(res, statuscode, message){
 return res.status(statuscode).json({
    message
  })
}
// 5. Delete ms for evryone
export async function deleteMessage(req, res, next) {
  try {
    const message = await Message.findByPk(
      req.params.messageId
    );
    
  
    // Check whether message exists and belongs to logged-in user
    if (!message || message.senderId !== req.user.id) {
      errorMessage(res,404,'message not found')
    }

    // Prevent deleting an already deleted message
    if (message.deletedAt) {
      errorMessage(res, 400,'Message is already deleted')
    }

    // Check conversation membership
    const membership = await requireMembership(
      message.ConversationId,
      req.user.id
    );

    if (!membership) {
      errorMessage(res, 403, 'Not a conversation member')
    }

    const deletedAt = new Date();

    //save deletion history and update original message together
    await Message.sequelize.transaction(async (t) => {

      // 1. Store original message in MessageDeletion table
      await MessageDeletion.create(
        {
          MessageId: message.id,
          ConversationId: message.ConversationId,
          senderId: message.senderId,
          deletedByUserId: req.user.id,
          contentSnapshot: message.content,
          messageType: message.type,
          originalCreatedAt: message.createdAt,
          deletedAt,
        },
      { transaction: t }
      );
//mark original message as deleted
      await message.update(
        {
        content: null,
         attachmentUrl: null,
       deletedAt,
        },
        { transaction: t }
      );
    });
    // notify all users in this conversation
    req.app.get('io') ?.to(`conversation:${message.ConversationId}`) .emit('message:deleted', {
       id: message.id,
      conversationId: message.ConversationId,
        deletedAt,
      });
    return res.json({
      message: 'Message deleted for everyone.',
    });
  } catch (error) {
    return next(error);
  }
}