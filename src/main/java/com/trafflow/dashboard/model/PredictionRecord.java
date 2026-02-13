package com.trafflow.dashboard.model;

public record PredictionRecord(
        String signal,
        String severity,
        String recommendation,
        int expectedDelaySeconds
) {
}
