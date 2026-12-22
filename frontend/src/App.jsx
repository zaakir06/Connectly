
import { useEffect, useState, useCallback } from "react";
import {
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import { useNavigate } from "react-router-dom";
import Sidebar from "./components/Sidebar/Sidebar";
import ChatList from "./components/ChatList/ChatList";
import ChatWindow from "./components/ChatWindow/ChatWindow";
import GroupInfo from "./components/GroupInfo/GroupInfo";
import News from "./pages/News";

import { apiRequest, removeToken } from "./services/api";

import "./App.css";

function MainLayout() {
  const location = useLocation();
  const currentPage = location.pathname;

  const [selectedChat, setSelectedChat] = useState(null);
  const [latestMessages, setLatestMessages] = useState({});
  const [chats, setChats] = useState([]);

  const token = localStorage.getItem("chat_token");

  const section =
    currentPage === "/work"
      ? "work"
      : currentPage === "/friends"
        ? "friends"
        : currentPage === "/archive"
          ? "archive"
          : "all";

  const isChatPage = [
    "/all-chats",
    "/work",
    "/friends",
    "/archive",
  ].includes(currentPage);

const navigate = useNavigate();

// LOGOUT
const handleLogout = () => {
  removeToken();
  setSelectedChat(null);
  setLatestMessages({});
  setChats([]);
  navigate("/login");
};

  // LOAD CONVERSATIONS of the respective users
  const loadChats = useCallback(async () => {
    if (!token) return;

    try {
      const data = await apiRequest("/conversations");

      const formattedChats = (data.conversations || []).map((chat) => {
        const currentUserId = chat.membership?.UserId;
        const members = chat.Users || [];

        const otherUsers = members.filter(
          (user) => user.id !== currentUserId
        );

        const name =
          chat.title ||
          otherUsers.map((user) => user.name).join(", ") ||
          "Conversation";

        const lastMessage = chat.Messages?.[0];
        const otherUser = otherUsers[0];

        return {
          id: chat.id,
          name,
          image: chat.avatarUrl || otherUser?.avatarUrl,
          initials: name.charAt(0).toUpperCase(),

          group: chat.type === "group",
          members,
          myRole: chat.membership?.role || "member",

          archived: Boolean(chat.membership?.archivedAt),
          pinned: chat.membership?.isPinned,
          read: false,
          unread: 0,
          category: "all",

          message: lastMessage?.content || "No messages yet",

          lastMessage: lastMessage
            ? {
                id: lastMessage.id,
                content: lastMessage.content,
                senderId: lastMessage.senderId,
                sender: lastMessage.sender,
                createdAt: lastMessage.createdAt,
              }
            : null,

          time: lastMessage
            ? new Date(lastMessage.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "",

          otherUserId: otherUser?.id,
          isOnline: Boolean(otherUser?.isOnline),
          lastSeenAt: otherUser?.lastSeenAt || null,
        };
      });

      setChats(formattedChats);
    } catch (error) {
      console.error("Failed to load conversations:", error.message);
    }
  }, [token]);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  // SELECT A CONVERSATION
  useEffect(() => {
    if (!isChatPage || chats.length === 0) return;

    setSelectedChat((previous) => {
      const availableChats = chats.filter((chat) => {
        if (section === "archive") return chat.archived;
        if (section === "all") return !chat.archived;

        return chat.category === section && !chat.archived;
      });

      return (
        availableChats.find((chat) => chat.id === previous?.id) ||
        availableChats[0] ||
        null
      );
    });
  }, [chats, section, isChatPage]);

  // UPDATE LATEST MESSAGE
  const handleMessageSent = useCallback((chatId, message) => {
    if (!message) return;

    setLatestMessages((previous) => ({
      ...previous,
      [chatId]: message,
    }));
  }, []);

  // UPDATE ONLINE/OFFLINE STATUS
  const handlePresenceChanged = useCallback(
    (userId, isOnline, lastSeenAt) => {
      setChats((previous) =>
        previous.map((chat) =>
          chat.otherUserId === userId
            ? { ...chat, isOnline, lastSeenAt }
            : chat
        )
      );

      setSelectedChat((previous) =>
        previous?.otherUserId === userId
          ? { ...previous, isOnline, lastSeenAt }
          : previous
      );
    },
    []
  );

  // AUTHENTICATION ROUTING
  if (!token && !["/login", "/register"].includes(currentPage)) {
    return <Navigate to="/login" replace />;
  }

  if (token && ["/login", "/register"].includes(currentPage)) {
    return <Navigate to="/all-chats" replace />;
  }

  if (currentPage === "/login") {
    return <Login />;
  }

  if (currentPage === "/register") {
    return <Register />;
  }

  return (
    <div className="app-container">
      <Sidebar onLogout={handleLogout} />

      {isChatPage && (
        <>
          <ChatList
            chats={chats}
            onSelectChat={setSelectedChat}
            selectedChat={selectedChat}
            latestMessages={latestMessages}
            section={section}
            onGroupCreated={loadChats}
          />

          {selectedChat ? (
            <>
              <ChatWindow
                selectedChat={selectedChat}
                onMessageSent={handleMessageSent}
                onPresenceChanged={handlePresenceChanged}
              />

              {selectedChat.group && (
                <GroupInfo
                  selectedChat={selectedChat}
                  onMembersUpdated={loadChats}
                />
              )}
            </>
          ) : (
            <div className="empty-section">
              <h2>No conversations found</h2>
            </div>
          )}
        </>
      )}

      <Routes>
        <Route path="/news" element={<News />} />

        <Route
          path="/profile"
          element={
            <div className="simple-page">
              <h2>Profile</h2>
              <p>Your profile information will appear here.</p>
            </div>
          }
        />

        <Route
          path="/edit"
          element={
            <div className="simple-page">
              <h2>Edit</h2>
              <p>Your settings will appear here.</p>
            </div>
          }
        />

        <Route
          path="*"
          element={<Navigate to="/all-chats" replace />}
        />
      </Routes>
    </div>
  );
}

function App() {
  return <MainLayout />;
}

export default App;
