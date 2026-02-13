package com.trafflow.dashboard.controller;

import com.trafflow.dashboard.model.PredictionRecord;
import com.trafflow.dashboard.model.SignalRecord;
import com.trafflow.dashboard.model.SummaryResponse;
import com.trafflow.dashboard.model.TimePoint;
import com.trafflow.dashboard.service.TrafficDataService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class TrafficController {

    private final TrafficDataService trafficDataService;

    public TrafficController(TrafficDataService trafficDataService) {
        this.trafficDataService = trafficDataService;
    }

    @GetMapping("/summary")
    public SummaryResponse summary() {
        return trafficDataService.getSummary();
    }

    @GetMapping("/signals")
    public List<SignalRecord> signals() {
        return trafficDataService.getSignals();
    }

    @GetMapping("/timeseries")
    public List<TimePoint> timeSeries() {
        return trafficDataService.getTimeSeries();
    }

    @GetMapping("/predictions")
    public List<PredictionRecord> predictions() {
        return trafficDataService.getPredictions();
    }
}
