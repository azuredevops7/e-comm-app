package com.example.ecommerce.controller;

import com.example.ecommerce.dto.order.OrderCreateRequest;
import com.example.ecommerce.dto.order.OrderResponse;
import com.example.ecommerce.entity.User;
import com.example.ecommerce.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService orderService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse placeOrder(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody OrderCreateRequest request
    ) {
        return orderService.placeOrder(user.getId(), request);
    }

    @GetMapping("/me")
    public List<OrderResponse> getOrderHistory(@AuthenticationPrincipal User user) {
        return orderService.getOrderHistory(user.getId());
    }
}
