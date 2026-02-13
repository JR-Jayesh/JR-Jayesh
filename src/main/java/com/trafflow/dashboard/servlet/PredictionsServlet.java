package com.trafflow.dashboard.servlet;

import com.trafflow.dashboard.service.TrafficDataService;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.context.support.WebApplicationContextUtils;

import java.io.IOException;

@WebServlet(urlPatterns = "/servlet/predictions")
public class PredictionsServlet extends BaseJsonServlet {

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        WebApplicationContext context = WebApplicationContextUtils.getWebApplicationContext(getServletContext());
        TrafficDataService service = context.getBean(TrafficDataService.class);
        writeJson(resp, service.getPredictions());
    }
}
