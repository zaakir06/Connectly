
import { Op } from 'sequelize';
import { User } from '../models/index.js';

// 1. SEARCH USERS
export async function searchUsers(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();

    if (!q) {
      return res.json({ users: [] });
    }

    const users = await User.findAll({
      where: {
        id: {
          [Op.ne]: req.user.id,
        },
        [Op.or]: [
          {
            name: {
              [Op.iLike]: `%${q}%`,
            },
          },
          {
            username: {
              [Op.iLike]: `%${q}%`,
            },
          },
        ],
      },
      attributes: ['id', 'name', 'username', 'avatarUrl', 'about'],
      limit: 20,
      order: [['name', 'ASC']],
    });

    return res.json({ users });
  } catch (error) {
    return next(error);
  }
}

// 2. UPDATE USER PROFILE
export async function updateProfile(req, res, next) {
  try {
    const { name, about, avatarUrl } = req.body;

    await req.user.update({
      ...(name !== undefined && { name }),
      ...(about !== undefined && { about }),
      ...(avatarUrl !== undefined && { avatarUrl }),
    });

    return res.json({
      user: req.user,
    });
  } catch (error) {
    return next(error);
  }
}
