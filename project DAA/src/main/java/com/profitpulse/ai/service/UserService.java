package com.profitpulse.ai.service;

import com.profitpulse.ai.model.User;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class UserService {
    private final ConcurrentHashMap<String, User> users = new ConcurrentHashMap<>();

    public UserService() {
        // Preload a default user for testing convenience
        String today = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
        User defaultUser = new User("Mahesh Patil", "mahesh", "mahesh@profitpulse.ai", "password123", today);
        users.put("mahesh", defaultUser);
        
        User defaultUser2 = new User("Hemanth C", "hemanth", "hemanth@profitpulse.ai", "password123", today);
        users.put("hemanth", defaultUser2);
    }

    public boolean isUsernameTaken(String username) {
        if (username == null) return true;
        return users.containsKey(username.toLowerCase().trim());
    }

    public synchronized User registerUser(User user) {
        if (user == null || user.getUsername() == null || user.getPassword() == null) {
            throw new IllegalArgumentException("Invalid registration parameters.");
        }
        
        String usernameKey = user.getUsername().toLowerCase().trim();
        if (users.containsKey(usernameKey)) {
            throw new IllegalArgumentException("Username is already taken.");
        }

        String today = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
        user.setRegistrationDate(today);
        user.setUsername(user.getUsername().trim());
        
        users.put(usernameKey, user);
        return user;
    }

    public User authenticate(String usernameOrEmail, String password) {
        if (usernameOrEmail == null || password == null) return null;
        
        String input = usernameOrEmail.toLowerCase().trim();
        
        // Search by username
        User user = users.get(input);
        
        // If not found by username, search by email
        if (user == null) {
            for (User u : users.values()) {
                if (u.getEmail().toLowerCase().trim().equals(input)) {
                    user = u;
                    break;
                }
            }
        }

        if (user != null && user.getPassword().equals(password)) {
            // Return user details without password for security
            return new User(user.getFullName(), user.getUsername(), user.getEmail(), null, user.getRegistrationDate());
        }
        
        return null;
    }

    public synchronized User updateProfile(String username, String fullName, String email) {
        String usernameKey = username.toLowerCase().trim();
        User user = users.get(usernameKey);
        if (user == null) {
            throw new IllegalArgumentException("User not found.");
        }

        if (fullName != null && !fullName.trim().isEmpty()) {
            user.setFullName(fullName.trim());
        }

        if (email != null && !email.trim().isEmpty()) {
            user.setEmail(email.trim());
        }

        return new User(user.getFullName(), user.getUsername(), user.getEmail(), null, user.getRegistrationDate());
    }

    public synchronized boolean changePassword(String username, String oldPassword, String newPassword) {
        String usernameKey = username.toLowerCase().trim();
        User user = users.get(usernameKey);
        if (user == null) {
            throw new IllegalArgumentException("User not found.");
        }

        if (!user.getPassword().equals(oldPassword)) {
            return false; // Old password doesn't match
        }

        if (newPassword == null || newPassword.trim().isEmpty()) {
            throw new IllegalArgumentException("New password cannot be empty.");
        }

        user.setPassword(newPassword);
        return true;
    }
}
