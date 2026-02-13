package com.trafflow.dashboard.model;

public record TimePoint(
        String label,
        int vehicles,
        int speed,
        int congestion
) {
}
