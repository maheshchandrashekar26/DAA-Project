// Setup Chart.js visual defaults
if (typeof Chart !== 'undefined') {
    Chart.defaults.color = '#cbd5e1';
    Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";
    Chart.defaults.font.size = 12;
}

/**
 * Creates the main stock price line chart with highlights on Buy and Sell points.
 */
function createPriceChart(canvasId, dates, prices, buyDate, sellDate) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    
    // Find index of buy and sell dates
    const buyIdx = dates.indexOf(buyDate);
    const sellIdx = dates.indexOf(sellDate);

    // Create gradient fill
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(192, 132, 252, 0.15)');
    gradient.addColorStop(1, 'rgba(8, 7, 16, 0.0)');

    // Configuration of point properties
    const pointRadii = prices.map((_, idx) => (idx === buyIdx || idx === sellIdx) ? 8 : 0);
    const pointHoverRadii = prices.map((_, idx) => (idx === buyIdx || idx === sellIdx) ? 10 : 4);
    const pointBg = prices.map((_, idx) => idx === buyIdx ? '#34d399' : (idx === sellIdx ? '#f472b6' : 'transparent'));
    const pointBorder = prices.map((_, idx) => idx === buyIdx ? '#34d399' : (idx === sellIdx ? '#f472b6' : 'transparent'));

    return new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [{
                label: 'Stock Price (₹)',
                data: prices,
                borderColor: '#c084fc',
                borderWidth: 2,
                backgroundColor: gradient,
                fill: true,
                tension: 0.3,
                pointRadius: pointRadii,
                pointHoverRadius: pointHoverRadii,
                pointBackgroundColor: pointBg,
                pointBorderColor: pointBorder,
                pointBorderWidth: 3,
                pointHoverBackgroundColor: pointBg,
                pointHoverBorderWidth: 4,
                pointHoverBorderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(22, 17, 36, 0.95)',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    borderColor: 'rgba(192, 132, 252, 0.3)',
                    borderWidth: 1,
                    padding: 10,
                    cornerRadius: 8,
                    displayColors: false,
                    callbacks: {
                        label: function(context) {
                            const idx = context.dataIndex;
                            let val = '₹' + context.raw.toFixed(2);
                            if (idx === buyIdx) return 'BUY POINT: ' + val;
                            if (idx === sellIdx) return 'SELL POINT: ' + val;
                            return 'Price: ' + val;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.02)' },
                    ticks: { maxTicksLimit: 12 }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.02)' },
                    ticks: {
                        callback: function(value) { return '₹' + value; }
                    }
                }
            }
        }
    });
}

/**
 * Creates the trend analysis chart comparing prices against the Sliding Window SMA.
 */
function createTrendChart(canvasId, dates, prices, smaValues) {
    const ctx = document.getElementById(canvasId).getContext('2d');

    return new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [
                {
                    label: 'Close Price',
                    data: prices,
                    borderColor: '#64748b',
                    borderWidth: 1.5,
                    borderDash: [3, 3],
                    pointRadius: 0,
                    fill: false,
                    tension: 0.2
                },
                {
                    label: '5-Day Window SMA',
                    data: smaValues,
                    borderColor: '#34d399',
                    borderWidth: 2,
                    pointRadius: 0,
                    fill: false,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: { boxWidth: 12 }
                },
                tooltip: {
                    backgroundColor: 'rgba(22, 17, 36, 0.95)',
                    borderColor: 'rgba(52, 211, 153, 0.25)',
                    borderWidth: 1,
                    padding: 10,
                    cornerRadius: 8
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.02)' },
                    ticks: { maxTicksLimit: 12 }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.02)' },
                    ticks: { callback: function(value) { return '₹' + value; } }
                }
            }
        }
    });
}

/**
 * Creates a bar chart showing the execution speed comparisons of each algorithm.
 */
function createPerformanceChart(canvasId, runtimesUs) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    
    const barColors = [
        'rgba(248, 113, 113, 0.65)',  // Brute Force (Red)
        'rgba(96, 165, 250, 0.65)',   // Greedy (Blue)
        'rgba(192, 132, 252, 0.65)',  // DP (Purple)
        'rgba(244, 114, 182, 0.65)'   // Sliding Window (Pink)
    ];
    const borderColors = [
        '#f87171',
        '#60a5fa',
        '#c084fc',
        '#f472b6'
    ];

    return new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Brute Force', 'Greedy', 'Dynamic Prog.', 'Sliding Window'],
            datasets: [{
                label: 'Execution Time (µs)',
                data: runtimesUs,
                backgroundColor: barColors,
                borderColor: borderColors,
                borderWidth: 1.5,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(22, 17, 36, 0.95)',
                    padding: 10,
                    cornerRadius: 8,
                    callbacks: {
                        label: function(context) {
                            return 'Time: ' + context.raw.toFixed(2) + ' µs';
                        }
                    }
                }
            },
            scales: {
                x: { grid: { display: false } },
                y: {
                    title: { display: true, text: 'Time in Microseconds (µs)', color: '#64748b' },
                    grid: { color: 'rgba(255, 255, 255, 0.02)' },
                    ticks: {
                        callback: function(value) {
                            if (value >= 1000) return (value / 1000).toFixed(1) + 'ms';
                            return value + ' µs';
                        }
                    }
                }
            }
        }
    });
}

/**
 * Creates the operations growth comparison curve plot (Brute Force vs Greedy)
 */
function createComplexityChart(canvasId) {
    const ctx = document.getElementById(canvasId).getContext('2d');

    return new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['10', '100', '1000', '10000'],
            datasets: [
                {
                    label: 'Brute Force - O(N²)',
                    data: [100, 10000, 1000000, 100000000],
                    borderColor: '#f87171',
                    backgroundColor: 'rgba(248, 113, 113, 0.05)',
                    borderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    fill: true,
                    tension: 0.15
                },
                {
                    label: 'Greedy - O(N)',
                    data: [10, 100, 1000, 10000],
                    borderColor: '#60a5fa',
                    backgroundColor: 'rgba(96, 165, 250, 0.05)',
                    borderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    fill: true,
                    tension: 0.15
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: { boxWidth: 12 }
                },
                tooltip: {
                    backgroundColor: 'rgba(22, 17, 36, 0.95)',
                    borderColor: 'rgba(192, 132, 252, 0.25)',
                    borderWidth: 1,
                    padding: 10,
                    cornerRadius: 8,
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': ' + context.raw.toLocaleString() + ' operations';
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: { display: true, text: 'Input Data Size (N)', color: '#64748b' },
                    grid: { color: 'rgba(255, 255, 255, 0.02)' }
                },
                y: {
                    type: 'logarithmic',
                    title: { display: true, text: 'Operations Count (Log Scale)', color: '#64748b' },
                    grid: { color: 'rgba(255, 255, 255, 0.02)' },
                    ticks: {
                        callback: function(value) {
                            if (value === 10 || value === 100 || value === 1000 || value === 10000 || value === 100000 || value === 1000000 || value === 10000000 || value === 100000000) {
                                return value.toLocaleString();
                            }
                            return null;
                        }
                    }
                }
            }
        }
    });
}
