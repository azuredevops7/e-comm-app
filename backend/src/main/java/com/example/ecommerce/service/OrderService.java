package com.example.ecommerce.service;

import com.example.ecommerce.dto.order.OrderCreateRequest;
import com.example.ecommerce.dto.order.OrderItemRequest;
import com.example.ecommerce.dto.order.OrderItemResponse;
import com.example.ecommerce.dto.order.OrderResponse;
import com.example.ecommerce.entity.Order;
import com.example.ecommerce.entity.OrderItem;
import com.example.ecommerce.entity.Product;
import com.example.ecommerce.exception.BadRequestException;
import com.example.ecommerce.exception.ResourceNotFoundException;
import com.example.ecommerce.repository.OrderRepository;
import com.example.ecommerce.repository.ProductRepository;
import com.example.ecommerce.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class OrderService {
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    @Transactional
    public OrderResponse placeOrder(Long userId, OrderCreateRequest request) {
        // Combine repeated product IDs so stock checks and totals stay correct.
        Map<Long, Long> quantities = new LinkedHashMap<>();
        for (OrderItemRequest item : request.items()) {
            quantities.merge(item.productId(), item.quantity().longValue(), Long::sum);
        }

        Order order = new Order();
        order.setUser(userRepository.getReferenceById(userId));
        BigDecimal total = BigDecimal.ZERO;

        for (Map.Entry<Long, Long> requestedItem : quantities.entrySet()) {
            Product product = productRepository.findByIdForUpdate(requestedItem.getKey())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Product " + requestedItem.getKey() + " was not found."
                    ));
            long quantity = requestedItem.getValue();
            if (quantity > product.getStockQuantity()) {
                throw new BadRequestException(
                        "Not enough stock for " + product.getName() + ". Available: "
                                + product.getStockQuantity() + "."
                );
            }

            int orderQuantity = Math.toIntExact(quantity);
            product.setStockQuantity(product.getStockQuantity() - orderQuantity);
            total = total.add(product.getPrice().multiply(BigDecimal.valueOf(quantity)));

            OrderItem orderItem = new OrderItem();
            orderItem.setProduct(product);
            orderItem.setProductName(product.getName());
            orderItem.setUnitPrice(product.getPrice());
            orderItem.setQuantity(orderQuantity);
            order.addItem(orderItem);
        }

        order.setTotalAmount(total);
        return toResponse(orderRepository.save(order));
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getOrderHistory(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private OrderResponse toResponse(Order order) {
        List<OrderItemResponse> items = new ArrayList<>();
        for (OrderItem item : order.getItems()) {
            items.add(new OrderItemResponse(
                    item.getId(),
                    item.getProduct() == null ? null : item.getProduct().getId(),
                    item.getProductName(),
                    item.getUnitPrice(),
                    item.getQuantity()
            ));
        }
        return new OrderResponse(
                order.getId(), order.getTotalAmount(), order.getStatus(), order.getCreatedAt(), items
        );
    }
}
