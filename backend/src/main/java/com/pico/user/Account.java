package com.pico.user;

import java.util.UUID;
import jakarta.persistence.*;


@Entity
@org.hibernate.annotations.DynamicUpdate
@Table(name="users")
@SecondaryTable(name="user_preferences", pkJoinColumns=@PrimaryKeyJoinColumn(name="user_id"))
public class Account {
    @Id private UUID id;
    private String email;
    private String fullName;
    private String passwordHash;
    @Column(table="user_preferences")
    private String theme;

    @Column(table="user_preferences") private String language = "en";
    @Column(table="user_preferences") private String locale = "en-US";
    @Column(table="user_preferences") private String chartRange = "1M";
    @Column(table="user_preferences") private boolean advanced;
    @Column(table="user_preferences") private boolean rising = true;
    @Column(table="user_preferences") private boolean alerts = true;
    @Column(table="user_preferences") private boolean moves = true;

    public void rename(String name) { fullName = name.strip(); }
    public void password(String hash) { passwordHash = hash; }
    public void customize(String language, String locale, String range, boolean advanced, boolean rising, boolean alerts, boolean moves) {
        if(language!=null) this.language = language;
        this.locale = locale;
        chartRange = range;
        this.advanced = advanced;
        this.rising = rising;
        this.alerts = alerts;
        this.moves = moves;
    }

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
    public Profile profile() { return new Profile(fullName, email, theme,language,locale,chartRange,advanced,rising,alerts,moves); }
    public record Profile(String fullName, String email, String theme, String language, String locale, String chartRange, boolean advanced, boolean rising, boolean alerts, boolean moves) {}
}
