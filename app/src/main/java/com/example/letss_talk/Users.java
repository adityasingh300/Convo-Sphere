package com.example.letss_talk;

/**
 * Domain model representing a registered ConvoSphere user.
 * Password hashes are handled exclusively by Firebase Auth and never persisted in RTDB.
 */
public class Users {
    private String profilepic;
    private String mail;
    private String UserPhone;
    private String userName;
    private String userId;
    private String lastMessage;
    private String status;
    private boolean online;
    private long lastSeen;

    public Users() {
    }

    public Users(String userId, String userName, String email, String profilepic, String status) {
        this.userId = userId;
        this.userName = userName;
        this.mail = email;
        this.profilepic = profilepic;
        this.status = status;
        this.online = false;
        this.lastSeen = System.currentTimeMillis();
    }

    public Users(String userId, String userName, String userPhone, String email, String profilepic, String status) {
        this(userId, userName, email, profilepic, status);
        this.UserPhone = userPhone != null ? userPhone : "";
    }

    public String getPhone() { return UserPhone; }
    public void setPhone(String phone) { this.UserPhone = phone; }

    public String getProfilepic() { return profilepic; }
    public void setProfilepic(String profilepic) { this.profilepic = profilepic; }

    public String getMail() { return mail; }
    public void setMail(String mail) { this.mail = mail; }

    public String getUserName() { return userName; }
    public void setUserName(String userName) { this.userName = userName; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getLastMessage() { return lastMessage; }
    public void setLastMessage(String lastMessage) { this.lastMessage = lastMessage; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public boolean isOnline() { return online; }
    public void setOnline(boolean online) { this.online = online; }

    public long getLastSeen() { return lastSeen; }
    public void setLastSeen(long lastSeen) { this.lastSeen = lastSeen; }
}
