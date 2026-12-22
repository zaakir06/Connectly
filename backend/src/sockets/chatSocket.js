
import jwt from 'jsonwebtoken';
import {
  User,
  ConversationMember,
  Message,
  MessageReceipt
} from '../models/index.js';

export function configureChatSocket(io) {

  // 1. SOCKET AUTHENTICATION
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findByPk(decoded.userId);

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      next();

    } catch (error) {
      next(new Error('Invalid socket token'));
    }
  });


  // 2. HANDLE SOCKET CONNECTION
  io.on('connection', async (socket) => {
    const userId = socket.user.id;

    try {
      socket.join(`user:${userId}`); // creates each user an personal room

      await User.update(          // updates to db
        { isOnline: true },
        { where: { id: userId } }
      );

      io.emit('presence:changed', {    //notifies connected clients
        userId,
        isOnline: true
      });


      // 3. JOIN CONVERSATION
      socket.on('conversation:join', async (conversationId, callback) => {
        try {
          const member = await ConversationMember.findOne({
            where: {
              ConversationId: conversationId,
              UserId: userId
            }
          });

          if (!member) {
            return callback?.({
              ok: false,
              message: 'Not a member of this conversation.'
            });
          }

          socket.join(`conversation:${conversationId}`);

          // Send the current online status of conversation members
          const members = await ConversationMember.findAll({
            where: {
              ConversationId: conversationId
            }
          });

          const memberIds = members
            .map((member) => member.UserId)
            .filter((id) => id !== userId);

          const users = await User.findAll({  // retrieve matching document
            where: {
              id: memberIds
            },
            attributes: ['id', 'name', 'isOnline', 'lastSeenAt']
          });

          users.forEach((user) => {
            socket.emit('presence:changed', {
              userId: user.id,
              name: user.name,
              isOnline: user.isOnline,
              lastSeenAt: user.lastSeenAt
            });
          });

          callback?.({ ok: true });

        } catch (error) {
          console.error('JOIN CONVERSATION ERROR:', error);

          callback?.({
            ok: false,
            message: 'Unable to join conversation.'
          });
        }
      });


      // 4. LEAVE CONVERSATION
      socket.on('conversation:leave', (conversationId) => {
        if (conversationId) {
          socket.leave(`conversation:${conversationId}`);
        }
      });



      // 5. MESSAGE DELIVERED
      socket.on('message:delivered', async ({ messageId } = {}, callback) => {
        try {
          if (!messageId) {
            return callback?.({
              ok: false,
              message: 'Message ID is required.'
            });
          }

          const message = await Message.findByPk(messageId);

          if (!message) {
            return callback?.({
              ok: false,
              message: 'Message not found.'
            });
          }

          const member = await ConversationMember.findOne({
            where: {
              ConversationId: message.ConversationId,
              UserId: userId
            }
          });

          if (!member || message.senderId === userId) {
            return callback?.({
              ok: false,
              message: 'Not authorized to acknowledge this message.'
            });
          }

          const receipt = await MessageReceipt.findOne({
            where: {
              MessageId: messageId,
              UserId: userId
            }
          });

          if (!receipt) {
            return callback?.({
              ok: false,
              message: 'Message receipt not found.'
            });
          }

          if (!receipt.deliveredAt) {
            await receipt.update({
              deliveredAt: new Date()
            });
          }

          const data = {
            messageId,
            conversationId: message.ConversationId,
            userId,
            deliveredAt: receipt.deliveredAt
          };

          io.to(`user:${message.senderId}`).emit(
            'message:receipt',
            {
              ...data,
              status: 'delivered'
            }
          );

          callback?.({
            ok: true,
            status: 'delivered'
          });

        } catch (error) {
          console.error('DELIVERY ERROR:', error);

          callback?.({
            ok: false,
            message: 'Unable to update delivery receipt.'
          });
        }
      });


      // 8. DISCONNECT
      socket.on('disconnect', async () => {
        try {
          const remaining = await io
            .in(`user:${userId}`) //room created for tht user
            .fetchSockets(); //retrieves the active socket connections in that room

          if (remaining.length === 0) {
            const lastSeenAt = new Date();

            await User.update(
              {
                isOnline: false,
                lastSeenAt
              },
              {
                where: { id: userId }
              }
            );

            io.emit('presence:changed', {
              userId,
              isOnline: false,
              lastSeenAt
            });
          }

        } catch (error) {
          console.error('Disconnect error:', error.message);
        }
      });

    } catch (error) {
      console.error('Socket connection error:', error.message);
      socket.disconnect(true);
    }
  });


  
}
