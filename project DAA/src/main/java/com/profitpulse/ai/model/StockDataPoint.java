package com.profitpulse.ai.model;

public class StockDataPoint {
    private String date;
    private double price;

    public StockDataPoint() {}

    public StockDataPoint(String date, double price) {
        this.date = date;
        this.price = price;
    }

    public String getDate() {
        return date;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public double getPrice() {
        return price;
    }

    public void setPrice(double price) {
        this.price = price;
    }

    @Override
    public String toString() {
        return "StockDataPoint{" +
                "date='" + date + '\'' +
                ", price=" + price +
                '}';
    }
}
