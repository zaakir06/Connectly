
import { useEffect, useState } from "react";
import {
  Search,
  Pin,
  CheckCheck,
  Plus,
  X,
  UserRound,
} from "lucide-react";

import { apiRequest } from "../../services/api";
import "./ChatList.css";

function ChatList({
  chats = [],
  onSelectChat,
  selectedChat,
  latestMessages = {},
  section = "all",
  onGroupCreated,
}) {
  const [searchTerm, setSearchTerm] = useState("");

  // Direct user search
  const [directSearch, setDirectSearch] = useState("");
  const [directUsers, setDirectUsers] = useState([]);
  const [loadingDirectUsers, setLoadingDirectUsers] = useState(false);
  const [openingChat, setOpeningChat] = useState(false);

  // Group creation
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupTitle, setGroupTitle] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [users, setUsers] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [creatingGroup, setCreatingGroup] = useState(false);

  const [error, setError] = useState("");

  // FILTER EXISTING CONVERSATIONS
  const filteredChats = chats.filter((chat) => {
    let matchesSection = true;

    if (section === "archive") {
      matchesSection = chat.archived;
    } else if (section === "all") {
      matchesSection = !chat.archived;
    } else {
      matchesSection =
        chat.category === section && !chat.archived;
    }

    return (
      matchesSection &&
      chat.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // SEARCH USERS FOR DIRECT CHAT
  useEffect(() => {
    if (!directSearch.trim()) {
      setDirectUsers([]);
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        setLoadingDirectUsers(true);
        setError("");

        const data = await apiRequest(
          `/users?q=${encodeURIComponent(directSearch.trim())}`
        );

        if (!cancelled) {
          setDirectUsers(data.users || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
          setDirectUsers([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingDirectUsers(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [directSearch]);

  // OPEN OR CREATE DIRECT CONVERSATION
  const handleOpenDirectChat = async (user) => {
    try {
      setOpeningChat(true);
      setError("");

      const data = await apiRequest("/conversations/direct", {
        method: "POST",
        body: JSON.stringify({
          userId: user.id,
        }),
      });

      const conversation = data.conversation;

      if (!conversation) {
        throw new Error("Unable to open this conversation.");
      }

      // Refresh the conversation list
      if (onGroupCreated) {
        await onGroupCreated();
      }

      const otherUser =
        conversation.Users?.find(
          (member) => member.id === user.id
        ) || user;

      const initials = otherUser.name
        ?.split(" ")
        .map((word) => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

      // Prepare the selected conversation
      const selectedConversation = {
        id: conversation.id,
        name: otherUser.name,
        image: otherUser.avatarUrl || null,
        initials: initials || "U",
        group: false,
        members: conversation.Users || [otherUser],
        otherUserId: otherUser.id,
        isOnline: false,
        lastSeenAt: null,
        archived: false,
        pinned: false,
        unread: 0,
        category: "all",
        message: "No messages yet",
        lastMessage: null,
        time: "",
      };

      setDirectSearch("");
      setDirectUsers([]);

      onSelectChat(selectedConversation);
    } catch (err) {
      setError(err.message || "Unable to open conversation.");
    } finally {
      setOpeningChat(false);
    }
  };

  // SEARCH USERS FOR GROUP CREATION
  useEffect(() => {
    if (!showGroupModal || !userSearch.trim()) {
      setUsers([]);
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        setLoadingUsers(true);
        setError("");

        const data = await apiRequest(
          `/users?q=${encodeURIComponent(userSearch.trim())}`
        );

        if (!cancelled) {
          setUsers(data.users || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoadingUsers(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [userSearch, showGroupModal]);

  // SELECT OR REMOVE GROUP MEMBERS
  const toggleMember = (userId) => {
    setSelectedMembers((previous) =>
      previous.includes(userId)
        ? previous.filter((id) => id !== userId)
        : [...previous, userId]
    );
  };

  // CLOSE GROUP MODAL
  const closeGroupModal = () => {
    setShowGroupModal(false);
    setGroupTitle("");
    setGroupDescription("");
    setUserSearch("");
    setUsers([]);
    setSelectedMembers([]);
    setError("");
  };

  // CREATE GROUP
  const handleCreateGroup = async () => {
    if (!groupTitle.trim()) {
      setError("Please enter a group name.");
      return;
    }

    if (selectedMembers.length === 0) {
      setError("Please select at least one member.");
      return;
    }

    try {
      setCreatingGroup(true);
      setError("");

      await apiRequest("/conversations/groups", {
        method: "POST",
        body: JSON.stringify({
          title: groupTitle.trim(),
          description: groupDescription.trim(),
          memberIds: selectedMembers,
        }),
      });

      closeGroupModal();

      if (onGroupCreated) {
        await onGroupCreated();
      }
    } catch (err) {
      setError(err.message || "Unable to create group.");
    } finally {
      setCreatingGroup(false);
    }
  };

  // GET MESSAGE PREVIEW AND SENDER LABEL
  const getMessagePreview = (chat) => {
    const message =
      latestMessages[chat.id] || chat.lastMessage;

    if (!message) {
      return "No messages yet";
    }

    const content = message.content || message.text || "";

    if (!content) {
      return "No messages yet";
    }

    const senderId = message.senderId;
    const senderName = message.sender?.name;

    if (message.isMine || message.senderLabel === "Me") {
      return `Me: ${content}`;
    }

    if (senderId && chat.currentUserId === senderId) {
      return `Me: ${content}`;
    }

    if (senderName) {
      return `${senderName}: ${content}`;
    }

    return content;
  };

  // GET MESSAGE TIME
  const getMessageTime = (chat) => {
    const message =
      latestMessages[chat.id] || chat.lastMessage;

    if (!message?.createdAt) {
      return chat.time || "";
    }

    return new Date(message.createdAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="chat-list">

      {/* SEARCH REGISTERED USERS */}
      <div className="direct-user-search">
        <div className="direct-search-input">
          <UserRound size={17} />

          <input
            type="text"
            placeholder="Find people by username..."
            value={directSearch}
            onChange={(event) =>
              setDirectSearch(event.target.value)
            }
          />

          {directSearch && (
            <button
              type="button"
              onClick={() => {
                setDirectSearch("");
                setDirectUsers([]);
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {directSearch.trim() && (
          <div className="direct-user-results">

            {loadingDirectUsers && (
              <p>Searching users...</p>
            )}

            {!loadingDirectUsers &&
              directUsers.length === 0 &&
              !error && (
                <p>No users found.</p>
              )}

            {directUsers.map((user) => (
              <button
                type="button"
                className="direct-user-option"
                key={user.id}
                onClick={() => handleOpenDirectChat(user)}
                disabled={openingChat}
              >
                <div className="direct-user-avatar">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                    />
                  ) : (
                    user.name?.charAt(0).toUpperCase()
                  )}
                </div>

                <div className="direct-user-details">
                  <strong>{user.name}</strong>
                  <span>@{user.username}</span>
                </div>
              </button>
            ))}

            {openingChat && (
              <p>Opening conversation...</p>
            )}
          </div>
        )}
      </div>

      {/* EXISTING CONVERSATION SEARCH */}
      <div className="chat-search">
        <Search size={16} />

        <input
          type="text"
          placeholder="Search conversations"
          value={searchTerm}
          onChange={(event) =>
            setSearchTerm(event.target.value)
          }
        />

        <button
          type="button"
          className="new-group-button"
          title="Create new group"
          onClick={() => setShowGroupModal(true)}
        >
          <Plus size={19} />
        </button>
      </div>

      {/* CONVERSATION LIST */}
      <div className="chat-list-items">
        {filteredChats.length > 0 ? (
          filteredChats.map((chat) => {
            const isSelected =
              selectedChat?.id === chat.id;

            return (
              <div
                key={chat.id}
                className={`chat-item ${
                  isSelected ? "selected-chat" : ""
                }`}
                onClick={() => onSelectChat(chat)}
              >
                <div className="chat-avatar">
                  {chat.image ? (
                    <img
                      src={chat.image}
                      alt={chat.name}
                    />
                  ) : (
                    <div className="group-avatar">
                      {chat.initials}
                    </div>
                  )}
                </div>

                <div className="chat-details">
                  <div className="chat-item-top">
                    <h4>{chat.name}</h4>
                    <span>{getMessageTime(chat)}</span>
                  </div>

                  <div className="chat-item-bottom">
                    <p>{getMessagePreview(chat)}</p>

                    {chat.pinned && (
                      <Pin
                        size={13}
                        className="pinned-icon"
                      />
                    )}

                    {chat.read && (
                      <CheckCheck
                        size={14}
                        className="read-icon"
                      />
                    )}

                    {chat.unread > 0 && (
                      <span className="unread-badge">
                        {chat.unread}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <p className="no-conversations">
            No conversations found
          </p>
        )}
      </div>

      {/* CREATE GROUP MODAL */}
      {showGroupModal && (
        <div
          className="group-modal-overlay"
          onClick={closeGroupModal}
        >
          <div
            className="group-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="group-modal-header">
              <h3>Create New Group</h3>

              <button
                type="button"
                className="group-modal-close"
                onClick={closeGroupModal}
              >
                <X size={20} />
              </button>
            </div>

            <label>Group name</label>

            <input
              type="text"
              placeholder="Enter group name"
              value={groupTitle}
              onChange={(event) =>
                setGroupTitle(event.target.value)
              }
            />

            <label>Description (optional)</label>

            <input
              type="text"
              placeholder="Enter group description"
              value={groupDescription}
              onChange={(event) =>
                setGroupDescription(event.target.value)
              }
            />

            <label>Add members</label>

            <input
              type="text"
              placeholder="Search users by name or username"
              value={userSearch}
              onChange={(event) =>
                setUserSearch(event.target.value)
              }
            />

            <div className="group-user-results">
              {loadingUsers && (
                <p>Searching users...</p>
              )}

              {!loadingUsers &&
                userSearch.trim() &&
                users.length === 0 && (
                  <p>No users found.</p>
                )}

              {users.map((user) => (
                <label
                  className="group-user-option"
                  key={user.id}
                >
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(user.id)}
                    onChange={() => toggleMember(user.id)}
                  />

                  <span>
                    {user.name} (@{user.username})
                  </span>
                </label>
              ))}
            </div>

            <p className="selected-member-count">
              {selectedMembers.length} member(s) selected
            </p>

            {error && (
              <p className="group-error">{error}</p>
            )}

            <button
              type="button"
              className="create-group-submit"
              onClick={handleCreateGroup}
              disabled={creatingGroup}
            >
              {creatingGroup
                ? "Creating..."
                : "Create Group"}
            </button>
          </div>
        </div>
      )}

      {error && !showGroupModal && (
        <p className="group-error">{error}</p>
      )}
    </div>
  );
}

export default ChatList;
