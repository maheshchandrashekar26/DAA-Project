package com.profitpulse.ai.service.algorithm;

import com.profitpulse.ai.model.AlgorithmResult;
import com.profitpulse.ai.model.StockDataPoint;
import java.util.List;

public class DynamicProgrammingTrading implements TradingAlgorithm {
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
            // DP table to store maximum profit up to day i
            double[] dp = new double[n];
            // Table to store the buy day index that achieves maximum profit up to day i
            int[] buyIndices = new int[n];
            // Table to store the sell day index that achieves maximum profit up to day i
            int[] sellIndices = new int[n];

            dp[0] = 0;
            buyIndices[0] = 0;
            sellIndices[0] = 0;

            int minPriceIndex = 0;

            for (int i = 1; i < n; i++) {
                double currentProfit = prices.get(i).getPrice() - prices.get(minPriceIndex).getPrice();
                if (currentProfit > dp[i - 1]) {
                    dp[i] = currentProfit;
                    buyIndices[i] = minPriceIndex;
                    sellIndices[i] = i;
                } else {
                    dp[i] = dp[i - 1];
                    buyIndices[i] = buyIndices[i - 1];
                    sellIndices[i] = sellIndices[i - 1];
                }

                if (prices.get(i).getPrice() < prices.get(minPriceIndex).getPrice()) {
                    minPriceIndex = i;
                }
            }

            maxProfit = dp[n - 1];
            int finalBuyIdx = buyIndices[n - 1];
            int finalSellIdx = sellIndices[n - 1];

            if (maxProfit > 0) {
                buyDate = prices.get(finalBuyIdx).getDate();
                buyPrice = prices.get(finalBuyIdx).getPrice();
                sellDate = prices.get(finalSellIdx).getDate();
                sellPrice = prices.get(finalSellIdx).getPrice();
            }
        }

        long endTime = System.nanoTime();
        long duration = endTime - startTime;

        if (maxProfit <= 0 && prices != null && !prices.isEmpty()) {
            buyDate = "N/A";
            sellDate = "N/A";
        }

        return new AlgorithmResult(
                "Dynamic Programming",
                maxProfit,
                buyDate,
                buyPrice,
                sellDate,
                sellPrice,
                duration,
                "O(n)",
                "O(n)"
            );
    }
}
