package com.profitpulse.ai.service.algorithm;

import com.profitpulse.ai.model.AlgorithmResult;
import com.profitpulse.ai.model.StockDataPoint;
import java.util.List;

public class BruteForceTrading implements TradingAlgorithm {
    @Override
    public AlgorithmResult solve(List<StockDataPoint> prices) {
        long startTime = System.nanoTime();
        double maxProfit = 0;
        String buyDate = "N/A";
        double buyPrice = 0;
        String sellDate = "N/A";
        double sellPrice = 0;

        if (prices != null && prices.size() >= 2) {
            int n = prices.size();
            for (int i = 0; i < n; i++) {
                for (int j = i + 1; j < n; j++) {
                    double profit = prices.get(j).getPrice() - prices.get(i).getPrice();
                    if (profit > maxProfit) {
                        maxProfit = profit;
                        buyDate = prices.get(i).getDate();
                        buyPrice = prices.get(i).getPrice();
                        sellDate = prices.get(j).getDate();
                        sellPrice = prices.get(j).getPrice();
                    }
                }
            }
        }

        long endTime = System.nanoTime();
        long duration = endTime - startTime;

        // If no transactions are profitable, buyDate/sellDate will be N/A. Let's adjust if maxProfit is 0
        if (maxProfit <= 0 && prices != null && !prices.isEmpty()) {
            buyDate = "N/A";
            sellDate = "N/A";
        }

        return new AlgorithmResult(
                "Brute Force",
                maxProfit,
                buyDate,
                buyPrice,
                sellDate,
                sellPrice,
                duration,
                "O(n²)",
                "O(1)"
        );
    }
}
