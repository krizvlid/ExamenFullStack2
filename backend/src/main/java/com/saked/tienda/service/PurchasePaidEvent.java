package com.saked.tienda.service;

import java.util.List;

public record PurchasePaidEvent(
        String buyOrder,
        String customerName,
        String customerEmail,
        String shippingAddress,
        long total,
        List<Item> items
) {
    public PurchasePaidEvent {
        items = List.copyOf(items);
    }

    public record Item(String sku, String name, int quantity, long unitPrice, long subtotal) {
    }
}
