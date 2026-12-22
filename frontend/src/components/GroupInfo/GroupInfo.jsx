
import { useEffect, useState } from "react";
import { ChevronUp, ChevronDown, UserPlus, X } from "lucide-react";
import { apiRequest } from "../../services/api";
import "./GroupInfo.css";

function GroupInfo({ selectedChat, onMembersUpdated }) {
  const [membersOpen, setMembersOpen] = useState(true);
  const [showAddMembers, setShowAddMembers] = useState(false);

  const [members, setMembers] = useState(selectedChat?.members || []);
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);

  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  const isAdmin = selectedChat?.myRole === "admin";

  useEffect(() => {
    setMembers(selectedChat?.members || []);
    setShowAddMembers(false);
    setSearch("");
    setUsers([]);
    setSelectedMembers([]);
    setError("");
  }, [selectedChat?.id, selectedChat?.members]);

  // SEARCH USERS
  useEffect(() => {
    if (!showAddMembers || !search.trim()) {
      setUsers([]);
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError("");

        const data = await apiRequest(
          `/users?q=${encodeURIComponent(search.trim())}`
        );

        if (!cancelled) {
          const existingIds = members.map((member) => member.id);

          setUsers(
            (data.users || []).filter(
              (user) => !existingIds.includes(user.id)
            )
          );
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, showAddMembers, members]);

  const toggleMember = (userId) => {
    setSelectedMembers((previous) =>
      previous.includes(userId)
        ? previous.filter((id) => id !== userId)
        : [...previous, userId]
    );
  };

  const handleAddMembers = async () => {
    if (selectedMembers.length === 0) {
      setError("Please select at least one person.");
      return;
    }

    try {
      setAdding(true);
      setError("");

      await apiRequest(
        `/conversations/${selectedChat.id}/members`,
        {
          method: "POST",
          body: JSON.stringify({
            memberIds: selectedMembers
          })
        }
      );

      setShowAddMembers(false);
      setSearch("");
      setUsers([]);
      setSelectedMembers([]);

      if (onMembersUpdated) {
        await onMembersUpdated();
      }
    } catch (err) {
      setError(err.message || "Unable to add members.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <aside className="group-info">
      <div className="members-card">
        <div className="members-card-header">
          <h3>{members.length} members</h3>

          <button
            type="button"
            onClick={() => setMembersOpen((previous) => !previous)}
            title="Toggle members"
          >
            {membersOpen ? (
              <ChevronUp size={17} />
            ) : (
              <ChevronDown size={17} />
            )}
          </button>
        </div>

        {membersOpen && (
          <>
            {isAdmin && (
              <button
                type="button"
                className="add-members-button"
                onClick={() => {
                  setError("");
                  setShowAddMembers(true);
                }}
              >
                <UserPlus size={15} />
                Add Members
              </button>
            )}

            <div className="members-list">
              {members.map((member) => (
                <div className="member-item" key={member.id}>
                  {member.avatarUrl ? (
                    <img src={member.avatarUrl} alt={member.name} />
                  ) : (
                    <div className="member-avatar-placeholder">
                      {member.name?.charAt(0)?.toUpperCase() || "U"}
                    </div>
                  )}

                  <div className="member-name">
                    {member.name}
                  </div>
                </div>
              ))}

              {members.length === 0 && (
                <p className="no-group-members">
                  No members found.
                </p>
              )}
            </div>
          </>
        )}
      </div>

      {showAddMembers && (
        <div
          className="add-members-overlay"
          onClick={() => setShowAddMembers(false)}
        >
          <div
            className="add-members-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="add-members-header">
              <h3>Add Group Members</h3>

              <button
                type="button"
                onClick={() => setShowAddMembers(false)}
              >
                <X size={19} />
              </button>
            </div>

            <input
              type="text"
              placeholder="Search users by name or username"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <div className="add-members-results">
              {loading && <p>Searching users...</p>}

              {!loading && search.trim() && users.length === 0 && (
                <p>No new users found.</p>
              )}

              {users.map((user) => (
                <label key={user.id} className="add-member-option">
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(user.id)}
                    onChange={() => toggleMember(user.id)}
                  />

                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name} />
                  ) : (
                    <div className="member-avatar-placeholder">
                      {user.name?.charAt(0)?.toUpperCase() || "U"}
                    </div>
                  )}

                  <span>
                    {user.name} (@{user.username})
                  </span>
                </label>
              ))}
            </div>

            <p className="selected-members-count">
              {selectedMembers.length} selected
            </p>

            {error && <p className="group-members-error">{error}</p>}

            <button
              type="button"
              className="confirm-add-members"
              onClick={handleAddMembers}
              disabled={adding}
            >
              {adding ? "Adding..." : "Add Members"}
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}

export default GroupInfo;
