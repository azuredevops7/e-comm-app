package com.example.ecommerce.dto.order;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        Long id,
        BigDecimal totalAmount,
        String status,
        Instant createdAt,
        List<OrderItemResponse> items
) {
}
