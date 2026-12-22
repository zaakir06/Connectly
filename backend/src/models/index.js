
import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

// USER MODEL
export const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(80),
    allowNull: false,
  },
  username: {
    type: DataTypes.STRING(40),
    allowNull: false,
    unique: true,
  },
  email: {
    type: DataTypes.STRING(160),
    allowNull: false,
    unique: true,
    validate: { isEmail: true },
  },
  passwordHash: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  avatarUrl: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  about: {
    type: DataTypes.STRING(160),
    defaultValue: 'Hey there! I am using Chat.',
  },
  lastSeenAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  isOnline: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  defaultScope: {
    attributes: {
      exclude: ['passwordHash'],
    },
  },
});

// CONVERSATION MODEL
export const Conversation = sequelize.define('Conversation', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  type: {
    type: DataTypes.ENUM('direct', 'group'),
    allowNull: false,
    defaultValue: 'direct',
  },
  title: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  description: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  avatarUrl: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  createdBy: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  lastMessageAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
});

// CONVERSATION MEMBER MODEL
export const ConversationMember = sequelize.define('ConversationMember', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  role: {
    type: DataTypes.ENUM('member', 'admin'),
    defaultValue: 'member',
  },
  joinedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  archivedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  clearedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  lastReadAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  indexes: [
    {
      unique: true,
      fields: ['ConversationId', 'UserId'],
    },
  ],
});


// MESSAGE MODEL
export const Message = sequelize.define('Message', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  type: {
    type: DataTypes.STRING(30),
    allowNull: false,
    defaultValue: 'text',
  },
  attachmentUrl: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  deletedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  indexes: [
    {
      fields: ['ConversationId', 'createdAt'],
    },
  ],
});


// MESSAGE RECEIPT MODEL
export const MessageReceipt = sequelize.define('MessageReceipt', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  deliveredAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  readAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  indexes: [
    {
      unique: true,
      fields: ['MessageId', 'UserId'],
    },
  ],
});

// NOTIFICATION MODEL
export const Notification = sequelize.define('Notification', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  type: {
    type: DataTypes.STRING(40),
    allowNull: false,
  },
  payload: {
    type: DataTypes.JSONB,
    defaultValue: {},
  },
  readAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
});
// deletion
export const MessageDeletion = sequelize.define('MessageDeletion',
  {
   id: {
   type: DataTypes.UUID,
  defaultValue: DataTypes.UUIDV4,
   primaryKey: true
  },

  MessageId: {
  type: DataTypes.UUID,
  allowNull: false,
    unique: true
  },

   ConversationId: {
    type: DataTypes.UUID,
  allowNull: false
  },
   senderId: {
     type: DataTypes.UUID,
     allowNull: false
   },
  deletedByUserId: {
     type: DataTypes.UUID,
    allowNull: false
    },
   contentSnapshot: {
      type: DataTypes.TEXT,
      allowNull: true
    },
     messageType: {
     type: DataTypes.STRING,
      allowNull: false
    },
     originalCreatedAt: {
      type: DataTypes.DATE,
     allowNull: false
    },
   deletedAt: {
     type: DataTypes.DATE,
     allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    timestamps: true
  }
);

// ASSOCIATIONS

User.belongsToMany(Conversation, {
  through: ConversationMember,
});

Conversation.belongsToMany(User, {
  through: ConversationMember,
});

Conversation.hasMany(ConversationMember);
ConversationMember.belongsTo(Conversation);

User.hasMany(ConversationMember);
ConversationMember.belongsTo(User);


User.hasMany(Message, {
  foreignKey: 'senderId',
  as: 'sentMessages',
});

Message.belongsTo(User, {
  foreignKey: 'senderId',
  as: 'sender',
});

Conversation.hasMany(Message);
Message.belongsTo(Conversation);

Message.hasMany(MessageReceipt);
MessageReceipt.belongsTo(Message);

User.hasMany(MessageReceipt);
MessageReceipt.belongsTo(User);

Message.belongsTo(Message, {
  foreignKey: 'replyToId',
  as: 'replyTo',
});

// MESSAGE DELETION ASSOCIATIONS
Message.hasOne(MessageDeletion, {
  foreignKey: 'MessageId',
});

MessageDeletion.belongsTo(Message, {
  foreignKey: 'MessageId',
});

Conversation.hasMany(MessageDeletion, {
  foreignKey: 'ConversationId',
});

MessageDeletion.belongsTo(Conversation, {
  foreignKey: 'ConversationId',
});

User.hasMany(MessageDeletion, {
  foreignKey: 'deletedByUserId',
  as: 'deletedMessages',
});

MessageDeletion.belongsTo(User, {
  foreignKey: 'deletedByUserId',
  as: 'deletedBy',
});

User.hasMany(Notification);
Notification.belongsTo(User);

// DATABASE SYNCHRONIZATION
export async function syncModels() {
  await sequelize.sync({ alter: true });
}