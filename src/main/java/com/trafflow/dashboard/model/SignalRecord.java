package com.trafflow.dashboard.model;

public record SignalRecord(
        String id,
        String corridor,
        double lat,
        double lng,
        int vehicles,
        double avgSpeed,
        int queue,
        String phase,
        int timeRemaining,
        String status
) {
}
