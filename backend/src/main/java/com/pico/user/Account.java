package com.pico.user;

import java.util.UUID;
import jakarta.persistence.*;


@Entity
@Table(name="users")
@SecondaryTable(name="user_preferences", pkJoinColumns=@PrimaryKeyJoinColumn(name="user_id"))
public class Account {
    @Id private UUID id;
    private String email;
    private String fullName;
    private String passwordHash;
    @Column(table="user_preferences")
    private String theme;

    protected Account() {}

    public Account(String name, String email, String hash, String theme) {
        id = UUID.randomUUID();
        fullName = name.strip();
        this.email = email;
        passwordHash = hash;
        this.theme = theme;
    }

    public UUID id() { return id; }
    public String hash() { return passwordHash; }
    public void changeTheme(String value) { theme = value; }
    public Profile profile() { return new Profile(fullName, email, theme); }
    public record Profile(String fullName, String email, String theme) {}
}
