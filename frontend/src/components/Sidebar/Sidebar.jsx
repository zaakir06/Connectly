
import { NavLink } from "react-router-dom";

import {
  MessageCircle,
  BriefcaseBusiness,
  Users,
  Newspaper,
  Archive,
  UserRound,
  SlidersHorizontal,
  LogOut,
} from "lucide-react";

import "./Sidebar.css";

function Sidebar({ onLogout }) {
  const navigationItems = [
    {
      name: "All Chats",
      path: "/all-chats",
      icon: MessageCircle,
    },
    {
      name: "Work",
      path: "/work",
      icon: BriefcaseBusiness,
    },
    {
      name: "Friends",
      path: "/friends",
      icon: Users,
    },
    {
      name: "News",
      path: "/news",
      icon: Newspaper,
    },
    {
      name: "Archive",
      path: "/archive",
      icon: Archive,
    },
  ];

  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        {/* Keep your existing logo here */}
      </div>

      <nav className="sidebar-nav">
        {navigationItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
            >
              <div className="nav-icon">
                <Icon />
              </div>

              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-divider"></div>

      <div className="sidebar-bottom">
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `nav-item ${isActive ? "active" : ""}`
          }
        >
          <div className="nav-icon">
            <UserRound />
          </div>
          <span>Profile</span>
        </NavLink>

        <NavLink
          to="/edit"
          className={({ isActive }) =>
            `nav-item ${isActive ? "active" : ""}`
          }
        >
          <div className="nav-icon">
            <SlidersHorizontal />
          </div>
          <span>Edit</span>
        </NavLink>

        <button
          type="button"
          className="nav-item logout-item"
          onClick={onLogout}
        >
          <div className="nav-icon">
            <LogOut />
          </div>
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}

export default Sidebar;
