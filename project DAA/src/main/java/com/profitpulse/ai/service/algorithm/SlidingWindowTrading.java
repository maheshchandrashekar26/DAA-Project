package com.profitpulse.ai.service.algorithm;

import com.profitpulse.ai.model.AlgorithmResult;
import com.profitpulse.ai.model.StockDataPoint;
import java.util.List;

public class SlidingWindowTrading implements TradingAlgorithm {
    @Override
    public AlgorithmResult solve(List<StockDataPoint> prices) {
        long startTime = System.nanoTime();
        double maxProfit = 0;
        String buyDate = "N/A";
        double buyPrice = 0;
        String sellDate = "N/A";
        double sellPrice = 0;

        if (prices != null && prices.size() >= 2) {
            int left = 0; // Buy pointer
            int right = 1; // Sell pointer
            int n = prices.size();

            while (right < n) {
                double leftPrice = prices.get(left).getPrice();
                double rightPrice = prices.get(right).getPrice();
                double currentProfit = rightPrice - leftPrice;

                if (currentProfit > maxProfit) {
                    maxProfit = currentProfit;
                    buyPrice = leftPrice;
                    buyDate = prices.get(left).getDate();
                    sellPrice = rightPrice;
                    sellDate = prices.get(right).getDate();
                }

                if (rightPrice < leftPrice) {
                    left = right;
                }
                right++;
            }
        }

        long endTime = System.nanoTime();
        long duration = endTime - startTime;

        if (maxProfit <= 0 && prices != null && !prices.isEmpty()) {
            buyDate = "N/A";
            sellDate = "N/A";
        }

        return new AlgorithmResult(
                "Sliding Window",
                maxProfit,
                buyDate,
                buyPrice,
                sellDate,
                sellPrice,
                duration,
                "O(n)",
                "O(1)"
        );
    }

    /**
     * Calculates the Simple Moving Average (SMA) using an O(n) sliding window approach.
     * At each step, the window sum is updated in O(1) time by adding the new element and removing the old.
     */
    public static double[] calculateSMA(List<StockDataPoint> prices, int windowSize) {
        if (prices == null || prices.isEmpty()) {
            return new double[0];
        }
        int n = prices.size();
        double[] sma = new double[n];
        if (windowSize <= 0) {
            windowSize = 5;
        }

        double windowSum = 0;
        for (int i = 0; i < n; i++) {
            windowSum += prices.get(i).getPrice();
            if (i >= windowSize) {
                windowSum -= prices.get(i - windowSize).getPrice();
                sma[i] = Math.round((windowSum / windowSize) * 100.0) / 100.0;
            } else {
                // Running average for the warm-up period
                sma[i] = Math.round((windowSum / (i + 1)) * 100.0) / 100.0;
            }
        }
        return sma;
    }
}
