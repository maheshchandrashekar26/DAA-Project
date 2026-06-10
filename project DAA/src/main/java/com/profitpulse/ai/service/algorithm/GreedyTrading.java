package com.profitpulse.ai.service.algorithm;

import com.profitpulse.ai.model.AlgorithmResult;
import com.profitpulse.ai.model.StockDataPoint;
import java.util.List;

public class GreedyTrading implements TradingAlgorithm {
    @Override
    public AlgorithmResult solve(List<StockDataPoint> prices) {
        long startTime = System.nanoTime();
        double maxProfit = 0;
        String buyDate = "N/A";
        double buyPrice = 0;
        String sellDate = "N/A";
        double sellPrice = 0;

        if (prices != null && prices.size() >= 2) {
            double minPrice = prices.get(0).getPrice();
            String minDate = prices.get(0).getDate();
            
            for (int i = 1; i < prices.size(); i++) {
                double currentPrice = prices.get(i).getPrice();
                double profit = currentPrice - minPrice;
                
                if (profit > maxProfit) {
                    maxProfit = profit;
                    buyPrice = minPrice;
                    buyDate = minDate;
                    sellPrice = currentPrice;
                    sellDate = prices.get(i).getDate();
                }
                
                if (currentPrice < minPrice) {
                    minPrice = currentPrice;
                    minDate = prices.get(i).getDate();
                }
            }
        }

        long endTime = System.nanoTime();
        long duration = endTime - startTime;

        if (maxProfit <= 0 && prices != null && !prices.isEmpty()) {
            buyDate = "N/A";
            sellDate = "N/A";
        }

        return new AlgorithmResult(
                "Greedy Algorithm",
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
}
