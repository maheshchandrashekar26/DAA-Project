package com.profitpulse.ai.service.algorithm;

import com.profitpulse.ai.model.AlgorithmResult;
import com.profitpulse.ai.model.StockDataPoint;
import java.util.List;

public interface TradingAlgorithm {
    AlgorithmResult solve(List<StockDataPoint> prices);
}
