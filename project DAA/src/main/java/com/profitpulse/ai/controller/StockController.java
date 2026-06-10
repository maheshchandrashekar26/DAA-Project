package com.profitpulse.ai.controller;

import com.profitpulse.ai.service.StockService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/stocks")
@CrossOrigin(origins = "*")
public class StockController {

    private final StockService stockService;

    @Autowired
    public StockController(StockService stockService) {
        this.stockService = stockService;
    }

    @GetMapping("/compare")
    public ResponseEntity<?> getStockComparison() {
        try {
            Map<String, Object> analysisResult = stockService.analyzeStocks();
            return ResponseEntity.ok(analysisResult);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to run algorithms: " + e.getMessage()));
        }
    }

    @PostMapping("/custom-prices")
    public ResponseEntity<?> setCustomPrices(@RequestBody double[] prices) {
        if (prices == null || prices.length < 2) {
            return ResponseEntity.badRequest().body(Map.of("error", "At least 2 stock prices are required."));
        }
        try {
            stockService.setCustomPrices(prices);
            return ResponseEntity.ok(stockService.analyzeStocks());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to load custom prices: " + e.getMessage()));
        }
    }

    @PostMapping("/upload-csv")
    public ResponseEntity<?> uploadCSVFile(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Uploaded file is empty."));
        }
        try {
            stockService.loadFromCSV(file.getInputStream());
            return ResponseEntity.ok(stockService.analyzeStocks());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to process CSV file: " + e.getMessage()));
        }
    }

    @PostMapping("/reset")
    public ResponseEntity<?> resetToDefault() {
        try {
            stockService.loadDefaultDataset();
            return ResponseEntity.ok(stockService.analyzeStocks());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to reset to default dataset: " + e.getMessage()));
        }
    }

    @GetMapping("/trace")
    public ResponseEntity<?> getAlgorithmTrace(@RequestParam("prices") double[] prices, 
                                               @RequestParam("algorithm") String algorithm) {
        if (prices == null || prices.length == 0) {
            return ResponseEntity.badRequest().body(Map.of("error", "Stock prices are required."));
        }
        try {
            List<Map<String, Object>> trace = stockService.getAlgorithmTrace(prices, algorithm);
            return ResponseEntity.ok(trace);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to compute trace: " + e.getMessage()));
        }
    }
}
