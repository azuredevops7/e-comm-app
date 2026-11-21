package com.example.ecommerce.dto.product;

import java.math.BigDecimal;
import java.time.Instant;

public record ProductResponse(
        Long id,
        Long categoryId,
        String categoryName,
        String name,
        String description,
        BigDecimal price,
        int stockQuantity,
        String imageUrl,
        Instant createdAt
) {
}
