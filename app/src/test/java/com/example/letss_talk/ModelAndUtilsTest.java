package com.example.letss_talk;

import org.junit.Test;
import static org.junit.Assert.*;

/**
 * Pure JVM unit tests for ConvoSphere domain models.
 */
public class ModelAndUtilsTest {

    @Test
    public void users_preservesProfileAndOnlineState() {
        Users user = new Users("uid1", "Aditya", "+919876543210", "aditya@example.com", "https://img.png", "Online");
        assertEquals("uid1", user.getUserId());
        assertEquals("Aditya", user.getUserName());
        assertEquals("+919876543210", user.getPhone());
        assertEquals("aditya@example.com", user.getMail());
        assertFalse(user.isOnline());
        user.setOnline(true);
        assertTrue(user.isOnline());
    }

    @Test
    public void msgModel_formatsTimestampCleanly() {
        msgModelclass msg = new msgModelclass("Hello ConvoSphere", "uid1", 1700000000000L);
        assertEquals("Hello ConvoSphere", msg.getMessage());
        assertEquals("uid1", msg.getSenderid());
        assertEquals(5, msg.getFormattedTime().length());
        assertTrue(msg.getFormattedTime().contains(":"));
    }
}
