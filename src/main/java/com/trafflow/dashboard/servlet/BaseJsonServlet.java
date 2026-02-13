package com.trafflow.dashboard.servlet;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

public abstract class BaseJsonServlet extends HttpServlet {

    protected final ObjectMapper objectMapper = new ObjectMapper();

    protected void writeJson(HttpServletResponse response, Object payload) throws IOException {
        response.setCharacterEncoding("UTF-8");
        response.setContentType("application/json");
        objectMapper.writeValue(response.getWriter(), payload);
    }
}
