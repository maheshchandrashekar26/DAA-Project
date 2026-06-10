package com.profitpulse.ai.service;

import com.profitpulse.ai.model.AlgorithmResult;
import com.profitpulse.ai.model.StockDataPoint;
import com.profitpulse.ai.service.algorithm.*;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class StockService {
    private List<StockDataPoint> currentStockData = new ArrayList<>();
    
    private final TradingAlgorithm bruteForce = new BruteForceTrading();
    private final TradingAlgorithm greedy = new GreedyTrading();
    private final TradingAlgorithm dynamicProgramming = new DynamicProgrammingTrading();
    private final TradingAlgorithm slidingWindow = new SlidingWindowTrading();

    public StockService() {
        loadDefaultDataset();
    }

    /**
     * Initializes the service with a standard default stock dataset in Indian Rupees (₹).
     */
    public void loadDefaultDataset() {
        currentStockData.clear();
        double[] defaultPrices = {
            1500.0, 1525.0, 1480.0, 1450.0, 1420.0, 1445.0, 1470.0, 1510.0, 1555.0, 1530.0,
            1580.0, 1625.0, 1600.0, 1650.0, 1720.0, 1680.0, 1705.0, 1650.0, 1620.0, 1590.0,
            1615.0, 1640.0, 1675.0, 1700.0, 1730.0, 1710.0, 1745.0, 1770.0, 1750.0, 1785.0
        };
        for (int i = 0; i < defaultPrices.length; i++) {
            currentStockData.add(new StockDataPoint("Day " + (i + 1), defaultPrices[i]));
        }
    }

    public List<StockDataPoint> getCurrentStockData() {
        return currentStockData;
    }

    /**
     * Loads stock data from custom prices array.
     */
    public void setCustomPrices(double[] prices) {
        currentStockData.clear();
        for (int i = 0; i < prices.length; i++) {
            currentStockData.add(new StockDataPoint("Day " + (i + 1), prices[i]));
        }
    }

    /**
     * Parses uploaded CSV data. Supports CSVs with headers (e.g. Date, Close/Price)
     * as well as raw lists of numbers.
     */
    public void loadFromCSV(InputStream inputStream) throws Exception {
        List<StockDataPoint> parsedPoints = new ArrayList<>();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(inputStream, StandardCharsets.UTF_8))) {
            String line;
            int lineCount = 0;
            int dateColIdx = -1;
            int priceColIdx = -1;
            boolean hasHeader = false;

            while ((line = reader.readLine()) != null) {
                line = line.trim();
                if (line.isEmpty()) continue;

                String[] tokens = line.split(",");
                if (lineCount == 0) {
                    // Check if first line is a header
                    boolean isHeaderLine = false;
                    for (int i = 0; i < tokens.length; i++) {
                        String t = tokens[i].trim().toLowerCase();
                        if (t.contains("date") || t.contains("time") || t.contains("day")) {
                            dateColIdx = i;
                            isHeaderLine = true;
                        }
                        if (t.contains("close") || t.contains("price") || t.contains("value") || t.contains("adj close")) {
                            priceColIdx = i;
                            isHeaderLine = true;
                        }
                    }
                    if (isHeaderLine) {
                        hasHeader = true;
                        lineCount++;
                        continue;
                    } else {
                        // No headers. Map column 0 as date if it contains letters, else defaults.
                        dateColIdx = tokens.length > 1 ? 0 : -1;
                        priceColIdx = tokens.length > 1 ? 1 : 0;
                    }
                }

                String dateVal = "Day " + (parsedPoints.size() + 1);
                double priceVal = 0.0;

                try {
                    if (tokens.length == 1) {
                        priceVal = Double.parseDouble(tokens[0].trim());
                    } else {
                        if (priceColIdx != -1 && priceColIdx < tokens.length) {
                            priceVal = Double.parseDouble(tokens[priceColIdx].trim());
                        } else {
                            priceVal = Double.parseDouble(tokens[1].trim());
                        }

                        if (dateColIdx != -1 && dateColIdx < tokens.length) {
                            String tempDate = tokens[dateColIdx].trim().replace("\"", "");
                            if (!tempDate.isEmpty()) {
                                dateVal = tempDate;
                            }
                        }
                    }
                    parsedPoints.add(new StockDataPoint(dateVal, priceVal));
                } catch (NumberFormatException e) {
                    // Skip invalid data rows
                }
                lineCount++;
            }
        }

        if (parsedPoints.size() < 2) {
            throw new IllegalArgumentException("CSV must contain at least 2 valid stock price records.");
        }
        this.currentStockData = parsedPoints;
    }

    /**
     * Executes all algorithms and builds comparison result maps.
     */
    public Map<String, Object> analyzeStocks() {
        Map<String, Object> analysis = new HashMap<>();
        
        // Run all four algorithms and capture metrics
        AlgorithmResult bfRes = bruteForce.solve(currentStockData);
        AlgorithmResult grRes = greedy.solve(currentStockData);
        AlgorithmResult dpRes = dynamicProgramming.solve(currentStockData);
        AlgorithmResult swRes = slidingWindow.solve(currentStockData);

        List<AlgorithmResult> results = List.of(bfRes, grRes, dpRes, swRes);

        // Trend analysis using 5-day sliding window SMA
        double[] sma = SlidingWindowTrading.calculateSMA(currentStockData, 5);
        String trend = determineMarketTrend(sma);

        analysis.put("results", results);
        analysis.put("prices", currentStockData);
        analysis.put("sma", sma);
        analysis.put("marketTrend", trend);

        // Global maximum profit recommendation details
        double maxProfit = dpRes.getMaxProfit();
        analysis.put("totalProfit", maxProfit);
        analysis.put("transactionCount", maxProfit > 0 ? 1 : 0);

        // Strategy Recommendation Logic
        String recommendedStrategy = "Dynamic Programming (Optimal O(N) time + memoization)";
        if (currentStockData.size() > 500) {
            recommendedStrategy = "Sliding Window (Linear time O(N) + O(1) auxiliary space, best for high-frequency streams)";
        }
        analysis.put("recommendedStrategy", recommendedStrategy);

        return analysis;
    }

    /**
     * Identifies whether the general price trend is an Uptrend, Downtrend, or Stable.
     */
    private String determineMarketTrend(double[] sma) {
        if (sma == null || sma.length < 5) return "Stable";
        int len = sma.length;
        
        // Compare average of last 3 values with average of prior 3 values
        double recentAvg = 0;
        double priorAvg = 0;
        int count = Math.min(3, len / 2);
        
        for (int i = 0; i < count; i++) {
            recentAvg += sma[len - 1 - i];
            priorAvg += sma[len - 1 - count - i];
        }
        
        recentAvg /= count;
        priorAvg /= count;

        double thresholdPercent = 0.005; // 0.5% threshold for stability
        double difference = (recentAvg - priorAvg) / priorAvg;

        if (difference > thresholdPercent) {
            return "Uptrend";
        } else if (difference < -thresholdPercent) {
            return "Downtrend";
        } else {
            return "Stable";
        }
    }

    /**
     * Generates a detailed step-by-step trace of how an algorithm processes prices.
     */
    public List<Map<String, Object>> getAlgorithmTrace(double[] prices, String algorithmName) {
        List<Map<String, Object>> trace = new ArrayList<>();
        if (prices == null || prices.length == 0) return trace;
        
        switch (algorithmName.toLowerCase().replace(" ", "").trim()) {
            case "bruteforce":
                int stepBF = 1;
                for (int i = 0; i < prices.length; i++) {
                    for (int j = i + 1; j < prices.length; j++) {
                        Map<String, Object> step = new HashMap<>();
                        step.put("step", stepBF++);
                        step.put("buyPrice", prices[i]);
                        step.put("sellPrice", prices[j]);
                        step.put("profit", prices[j] - prices[i]);
                        trace.add(step);
                    }
                }
                break;
                
            case "greedy":
                double minPrice = prices[0];
                double maxProfit = 0;
                for (int i = 0; i < prices.length; i++) {
                    double currentPrice = prices[i];
                    double profit = currentPrice - minPrice;
                    if (profit > maxProfit) {
                        maxProfit = profit;
                    }
                    if (currentPrice < minPrice) {
                        minPrice = currentPrice;
                    }
                    Map<String, Object> step = new HashMap<>();
                    step.put("step", i + 1);
                    step.put("currentPrice", currentPrice);
                    step.put("minPrice", minPrice);
                    step.put("maxProfit", maxProfit);
                    trace.add(step);
                }
                break;
                
            case "dynamicprogramming":
                int n = prices.length;
                double[] dp = new double[n];
                int[] buyIndices = new int[n];
                int[] sellIndices = new int[n];
                
                dp[0] = 0;
                buyIndices[0] = 0;
                sellIndices[0] = 0;
                int minPriceIdx = 0;
                
                Map<String, Object> step1 = new HashMap<>();
                step1.put("step", 1);
                step1.put("day", "Day 1");
                step1.put("price", prices[0]);
                step1.put("dpState", 0.0);
                step1.put("minPrice", prices[0]);
                step1.put("buyIdx", 1);
                step1.put("sellIdx", 1);
                trace.add(step1);

                for (int i = 1; i < n; i++) {
                    double currentProfit = prices[i] - prices[minPriceIdx];
                    if (currentProfit > dp[i - 1]) {
                        dp[i] = currentProfit;
                        buyIndices[i] = minPriceIdx;
                        sellIndices[i] = i;
                    } else {
                        dp[i] = dp[i - 1];
                        buyIndices[i] = buyIndices[i - 1];
                        sellIndices[i] = sellIndices[i - 1];
                    }
                    
                    if (prices[i] < prices[minPriceIdx]) {
                        minPriceIdx = i;
                    }
                    
                    Map<String, Object> step = new HashMap<>();
                    step.put("step", i + 1);
                    step.put("day", "Day " + (i + 1));
                    step.put("price", prices[i]);
                    step.put("dpState", dp[i]);
                    step.put("minPrice", prices[minPriceIdx]);
                    step.put("buyIdx", buyIndices[i] + 1);
                    step.put("sellIdx", sellIndices[i] + 1);
                    trace.add(step);
                }
                break;
                
            case "slidingwindow":
                int left = 0;
                int right = 0;
                double maxP = 0;
                int swStep = 1;
                
                while (right < prices.length) {
                    double leftPrice = prices[left];
                    double rightPrice = prices[right];
                    double currentProfit = rightPrice - leftPrice;
                    
                    if (currentProfit > maxP) {
                        maxP = currentProfit;
                    }
                    
                    Map<String, Object> step = new HashMap<>();
                    step.put("step", swStep++);
                    step.put("left", left + 1);
                    step.put("right", right + 1);
                    step.put("leftPrice", leftPrice);
                    step.put("rightPrice", rightPrice);
                    step.put("windowSize", (right - left + 1));
                    step.put("profit", currentProfit);
                    step.put("maxProfit", maxP);
                    
                    // Simple Moving Average of size 3 for visual stepper window metrics
                    double smaVal = 0;
                    int count = 0;
                    for (int k = Math.max(0, right - 2); k <= right; k++) {
                        smaVal += prices[k];
                        count++;
                    }
                    step.put("sma", Math.round((smaVal / count) * 100.0) / 100.0);
                    step.put("trend", (rightPrice > (smaVal / count)) ? "Uptrend" : ((rightPrice < (smaVal / count)) ? "Downtrend" : "Stable"));
                    
                    trace.add(step);
                    
                    if (rightPrice < leftPrice) {
                        left = right;
                    }
                    right++;
                }
                break;
        }
        return trace;
    }
}
