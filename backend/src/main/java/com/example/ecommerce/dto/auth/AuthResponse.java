package com.example.ecommerce.dto.auth;

public record AuthResponse(String token, UserSummary user) {
}
