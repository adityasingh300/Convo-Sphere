package com.example.letss_talk;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Domain model representing a single real-time chat message.
 */
public class msgModelclass {
    private String messageId;
    private String message;
    private String senderid;
    private long timeStamp;
    private String reaction;

    public msgModelclass() {
    }

    public msgModelclass(String message, String senderid, long timeStamp) {
        this.message = message;
        this.senderid = senderid;
        this.timeStamp = timeStamp;
    }

    public String getMessageId() { return messageId; }
    public void setMessageId(String messageId) { this.messageId = messageId; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getSenderid() { return senderid; }
    public void setSenderid(String senderid) { this.senderid = senderid; }

    public long getTimeStamp() { return timeStamp; }
    public void setTimeStamp(long timeStamp) { this.timeStamp = timeStamp; }

    public String getReaction() { return reaction; }
    public void setReaction(String reaction) { this.reaction = reaction; }

    /** Formats epoch timestamp into concise HH:mm display string. */
    public String getFormattedTime() {
        if (timeStamp <= 0) return "";
        return new SimpleDateFormat("HH:mm", Locale.getDefault()).format(new Date(timeStamp));
    }
}
