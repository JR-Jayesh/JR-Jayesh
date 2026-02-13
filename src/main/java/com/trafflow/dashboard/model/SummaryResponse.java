package com.trafflow.dashboard.model;

public record SummaryResponse(
        int totalSignals,
        int activeSignals,
        int criticalSignals,
        int totalVehicles,
        int unresolvedAlerts,
        int avgCongestion
) {
}
