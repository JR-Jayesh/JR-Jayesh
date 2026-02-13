package com.trafflow.dashboard.service;

import com.trafflow.dashboard.model.PredictionRecord;
import com.trafflow.dashboard.model.SignalRecord;
import com.trafflow.dashboard.model.SummaryResponse;
import com.trafflow.dashboard.model.TimePoint;
import org.springframework.stereotype.Service;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Random;

@Service
public class TrafficDataService {

    private static final DateTimeFormatter LABEL_FORMAT = DateTimeFormatter.ofPattern("HH:mm");

    public List<SignalRecord> getSignals() {
        Random random = new Random(System.currentTimeMillis() / 3000);

        List<SignalRecord> signals = new ArrayList<>();
        signals.add(buildSignal(random, "Connaught Place Circle", "Central Spine", 28.6315, 77.2167));
        signals.add(buildSignal(random, "India Gate Crossing", "Rajpath Corridor", 28.6129, 77.2295));
        signals.add(buildSignal(random, "Karol Bagh Junction", "West Link", 28.6519, 77.1909));
        signals.add(buildSignal(random, "Chandni Chowk Square", "Old Delhi Axis", 28.6506, 77.2303));
        signals.add(buildSignal(random, "Rajiv Chowk Metro", "Central Spine", 28.6330, 77.2194));
        signals.add(buildSignal(random, "ITO Intersection", "Yamuna Link", 28.6289, 77.2410));
        signals.add(buildSignal(random, "Kashmere Gate Crossing", "North Gateway", 28.6675, 77.2273));
        signals.add(buildSignal(random, "Lajpat Nagar Circle", "Ring South", 28.5677, 77.2432));
        return signals;
    }

    public SummaryResponse getSummary() {
        List<SignalRecord> signals = getSignals();
        int critical = (int) signals.stream().filter(s -> "CRITICAL".equals(s.status())).count();
        int totalVehicles = signals.stream().mapToInt(SignalRecord::vehicles).sum();
        int avgCongestion = (int) signals.stream().mapToInt(SignalRecord::queue).average().orElse(0);
        int unresolved = (int) signals.stream().filter(s -> !"HEALTHY".equals(s.status())).count();
        return new SummaryResponse(signals.size(), signals.size() - critical, critical, totalVehicles, unresolved, avgCongestion);
    }

    public List<TimePoint> getTimeSeries() {
        Random random = new Random(System.currentTimeMillis() / 5000);
        LocalTime now = LocalTime.now();
        List<TimePoint> points = new ArrayList<>();
        for (int i = 23; i >= 0; i--) {
            int vehicles = 2500 + random.nextInt(6200);
            int speed = 14 + random.nextInt(28);
            int congestion = 20 + random.nextInt(65);
            points.add(new TimePoint(now.minusHours(i).format(LABEL_FORMAT), vehicles, speed, congestion));
        }
        return points;
    }

    public List<PredictionRecord> getPredictions() {
        return getSignals().stream()
                .sorted(Comparator.comparingInt(SignalRecord::queue).reversed())
                .limit(6)
                .map(signal -> new PredictionRecord(
                        signal.id(),
                        signal.status(),
                        buildRecommendation(signal),
                        Math.max(15, signal.queue() * 2)
                ))
                .toList();
    }

    private String buildRecommendation(SignalRecord signal) {
        if ("CRITICAL".equals(signal.status())) {
            return "Increase green split by 12s, activate diversion messaging, and synchronize adjacent nodes.";
        }
        if ("WARNING".equals(signal.status())) {
            return "Extend green split by 6s and monitor queue propagation for next 10 minutes.";
        }
        return "Maintain adaptive cycle plan and continue periodic monitoring.";
    }

    private SignalRecord buildSignal(Random random, String id, String corridor, double lat, double lng) {
        int queue = 8 + random.nextInt(55);
        double avgSpeed = 10 + random.nextDouble() * 34;
        int vehicles = 250 + random.nextInt(1300);
        String phase = random.nextBoolean() ? "Green" : "Red";
        int timeRemaining = 4 + random.nextInt(55);

        String status = "HEALTHY";
        if (queue > 45 || avgSpeed < 14) {
            status = "CRITICAL";
        } else if (queue > 28 || avgSpeed < 22) {
            status = "WARNING";
        }

        return new SignalRecord(id, corridor, lat, lng, vehicles, Math.round(avgSpeed * 10.0) / 10.0, queue, phase, timeRemaining, status);
    }
}
