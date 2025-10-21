import BaseAgent from '../utils/baseAgent.js';

/**
 * Financial Analysis Agent
 * Provides comprehensive financial analysis of payroll history,
 * spending patterns, cost optimization insights, and trend analysis
 */

class FinancialAnalysisAgent extends BaseAgent {
  constructor() {
    super('Financial Analysis Agent', 'Analyzes payroll history and financial patterns');
  }

  /**
   * Execute financial analysis
   */
  async execute(input) {
    this.log('Executing financial analysis...');

    const { employeeId, query, requestHistory } = input;

    // Parse the query to determine analysis type
    const analysisType = this.parseAnalysisQuery(query);

    // Filter history for this employee
    const employeeHistory = this.filterEmployeeHistory(employeeId, requestHistory);

    // Perform the requested analysis
    let analysisResult;
    switch (analysisType.type) {
      case 'payroll_summary':
        analysisResult = this.analyzePayrollSummary(employeeHistory, analysisType.params);
        break;
      case 'spending_trends':
        analysisResult = this.analyzeSpendingTrends(employeeHistory);
        break;
      case 'asset_distribution':
        analysisResult = this.analyzeAssetDistribution(employeeHistory);
        break;
      case 'chain_usage':
        analysisResult = this.analyzeChainUsage(employeeHistory);
        break;
      case 'cost_analysis':
        analysisResult = this.analyzeCosts(employeeHistory);
        break;
      case 'payment_frequency':
        analysisResult = this.analyzePaymentFrequency(employeeHistory);
        break;
      case 'comprehensive':
        analysisResult = this.comprehensiveAnalysis(employeeHistory);
        break;
      default:
        analysisResult = this.comprehensiveAnalysis(employeeHistory);
    }

    const result = {
      timestamp: new Date().toISOString(),
      employeeId,
      query,
      analysisType: analysisType.type,
      periodCovered: this.calculatePeriodCovered(employeeHistory),
      analysis: analysisResult,
      insights: this.generateInsights(analysisResult, employeeHistory),
      recommendations: this.generateRecommendations(analysisResult, employeeHistory)
    };

    this.log('Financial analysis completed');

    return result;
  }

  /**
   * Parse analysis query to determine what type of analysis to perform
   */
  parseAnalysisQuery(query) {
    const queryLower = query.toLowerCase();

    if (queryLower.includes('previous') && queryLower.includes('payroll')) {
      const countMatch = query.match(/(\d+)/);
      const count = countMatch ? parseInt(countMatch[1]) : 5;
      return { type: 'payroll_summary', params: { count } };
    } else if (queryLower.includes('trend') || queryLower.includes('pattern')) {
      return { type: 'spending_trends', params: {} };
    } else if (queryLower.includes('asset') || queryLower.includes('distribution')) {
      return { type: 'asset_distribution', params: {} };
    } else if (queryLower.includes('chain')) {
      return { type: 'chain_usage', params: {} };
    } else if (queryLower.includes('cost') || queryLower.includes('fee')) {
      return { type: 'cost_analysis', params: {} };
    } else if (queryLower.includes('frequency') || queryLower.includes('schedule')) {
      return { type: 'payment_frequency', params: {} };
    } else {
      return { type: 'comprehensive', params: {} };
    }
  }

  /**
   * Filter request history for specific employee
   */
  filterEmployeeHistory(employeeId, requestHistory) {
    return requestHistory
      .filter(request => {
        const reqEmployeeId = request.jsonPayload?.employee?.id || request.employeeId;
        return reqEmployeeId === employeeId && request.status === 'done';
      })
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
  }

  /**
   * Analyze payroll summary for last N payments
   */
  analyzePayrollSummary(history, params) {
    const { count = 5 } = params;
    const recent = history.slice(0, count);

    const summary = recent.map(request => ({
      requestId: request.requestId || 'N/A',
      date: request.completedAt,
      totalsByAsset: request.jsonPayload?.payment?.totalsByAsset || [],
      chains: request.jsonPayload?.payment?.targetChains || [],
      totalCost: request.optimizedRoute?.costs?.total || 0
    }));

    const totalPaidByAsset = this.aggregateByAsset(summary);
    const averagePayment = this.calculateAverage(summary);

    return {
      payrollCount: summary.length,
      payrolls: summary,
      totalPaidByAsset,
      averagePayment
    };
  }

  /**
   * Analyze spending trends over time
   */
  analyzeSpendingTrends(history) {
    if (history.length === 0) {
      return { message: 'No payment history available' };
    }

    // Group by month
    const monthlyData = this.groupByMonth(history);

    // Calculate trends
    const trends = {
      byMonth: monthlyData,
      totalSpending: this.calculateTotalSpending(history),
      averageMonthlySpending: this.calculateAverageMonthlySpending(monthlyData),
      trend: this.calculateTrendDirection(monthlyData)
    };

    return trends;
  }

  /**
   * Analyze asset distribution preferences
   */
  analyzeAssetDistribution(history) {
    const assetCounts = {};
    const assetTotals = {};

    history.forEach(request => {
      const assets = request.jsonPayload?.payment?.totalsByAsset || [];
      assets.forEach(asset => {
        if (!assetCounts[asset.asset]) {
          assetCounts[asset.asset] = 0;
          assetTotals[asset.asset] = 0;
        }
        assetCounts[asset.asset]++;
        assetTotals[asset.asset] += asset.amount;
      });
    });

    const distribution = Object.keys(assetCounts).map(asset => ({
      asset,
      timesUsed: assetCounts[asset],
      totalAmount: assetTotals[asset],
      averageAmount: assetTotals[asset] / assetCounts[asset],
      percentage: (assetCounts[asset] / history.length) * 100
    }));

    return {
      distribution,
      mostUsedAsset: distribution.sort((a, b) => b.timesUsed - a.timesUsed)[0],
      totalAssets: distribution.length
    };
  }

  /**
   * Analyze chain usage patterns
   */
  analyzeChainUsage(history) {
    const chainCounts = {};

    history.forEach(request => {
      const chains = request.jsonPayload?.payment?.targetChains || [];
      chains.forEach(chain => {
        chainCounts[chain] = (chainCounts[chain] || 0) + 1;
      });
    });

    const usage = Object.entries(chainCounts).map(([chain, count]) => ({
      chain,
      timesUsed: count,
      percentage: (count / history.length) * 100
    }));

    return {
      usage,
      preferredChain: usage.sort((a, b) => b.timesUsed - a.timesUsed)[0],
      totalChains: usage.length
    };
  }

  /**
   * Analyze costs (gas fees, bridging costs, etc.)
   */
  analyzeCosts(history) {
    const costs = {
      totalGasFees: 0,
      totalBridgingCosts: 0,
      totalSwapCosts: 0,
      totalCosts: 0,
      costBreakdown: []
    };

    history.forEach(request => {
      const route = request.optimizedRoute;
      if (route && route.costs) {
        costs.totalGasFees += route.costs.execution || 0;
        costs.totalBridgingCosts += route.costs.bridging || 0;
        costs.totalSwapCosts += route.costs.swap || 0;
        costs.totalCosts += route.costs.total || 0;

        costs.costBreakdown.push({
          requestId: request.requestId,
          date: request.completedAt,
          gasFee: route.costs.execution || 0,
          bridgingCost: route.costs.bridging || 0,
          swapCost: route.costs.swap || 0,
          totalCost: route.costs.total || 0
        });
      }
    });

    costs.averageCostPerTransaction = costs.totalCosts / history.length;
    costs.costPercentages = {
      gas: (costs.totalGasFees / costs.totalCosts) * 100,
      bridging: (costs.totalBridgingCosts / costs.totalCosts) * 100,
      swap: (costs.totalSwapCosts / costs.totalCosts) * 100
    };

    return costs;
  }

  /**
   * Analyze payment frequency
   */
  analyzePaymentFrequency(history) {
    if (history.length < 2) {
      return { message: 'Insufficient data for frequency analysis' };
    }

    const intervals = [];
    for (let i = 0; i < history.length - 1; i++) {
      const date1 = new Date(history[i].completedAt);
      const date2 = new Date(history[i + 1].completedAt);
      const daysDiff = Math.abs((date1 - date2) / (1000 * 60 * 60 * 24));
      intervals.push(daysDiff);
    }

    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;

    let frequency = 'irregular';
    if (avgInterval >= 25 && avgInterval <= 35) {
      frequency = 'monthly';
    } else if (avgInterval >= 12 && avgInterval <= 16) {
      frequency = 'biweekly';
    } else if (avgInterval >= 6 && avgInterval <= 8) {
      frequency = 'weekly';
    }

    return {
      averageIntervalDays: avgInterval,
      detectedFrequency: frequency,
      intervals
    };
  }

  /**
   * Comprehensive analysis combining all metrics
   */
  comprehensiveAnalysis(history) {
    return {
      summary: this.analyzePayrollSummary(history, { count: 10 }),
      trends: this.analyzeSpendingTrends(history),
      assetDistribution: this.analyzeAssetDistribution(history),
      chainUsage: this.analyzeChainUsage(history),
      costs: this.analyzeCosts(history),
      frequency: this.analyzePaymentFrequency(history)
    };
  }

  /**
   * Generate insights from analysis
   */
  generateInsights(analysisResult, history) {
    const insights = [];

    // Cost insights
    if (analysisResult.costs) {
      const avgCost = analysisResult.costs.averageCostPerTransaction;
      if (avgCost > 10) {
        insights.push({
          type: 'cost',
          severity: 'high',
          message: `High average transaction cost ($${avgCost.toFixed(2)}). Consider using L2 chains more frequently.`
        });
      }
    }

    // Asset distribution insights
    if (analysisResult.assetDistribution) {
      const { mostUsedAsset } = analysisResult.assetDistribution;
      if (mostUsedAsset && mostUsedAsset.percentage > 80) {
        insights.push({
          type: 'diversification',
          severity: 'medium',
          message: `${mostUsedAsset.asset} accounts for ${mostUsedAsset.percentage.toFixed(1)}% of payments. Consider diversifying.`
        });
      }
    }

    // Trend insights
    if (analysisResult.trends && analysisResult.trends.trend) {
      insights.push({
        type: 'trend',
        severity: 'info',
        message: `Spending trend is ${analysisResult.trends.trend}`
      });
    }

    return insights;
  }

  /**
   * Generate recommendations based on analysis
   */
  generateRecommendations(analysisResult, history) {
    const recommendations = [];

    // Cost optimization recommendations
    if (analysisResult.costs) {
      const bridgingPercentage = analysisResult.costs.costPercentages.bridging;
      if (bridgingPercentage > 50) {
        recommendations.push({
          category: 'cost_optimization',
          priority: 'high',
          recommendation: 'Reduce bridging costs by consolidating payments on fewer chains',
          potentialSavings: `${bridgingPercentage.toFixed(1)}% reduction in total costs`
        });
      }
    }

    // Chain usage recommendations
    if (analysisResult.chainUsage) {
      const preferredChain = analysisResult.chainUsage.preferredChain;
      if (preferredChain && preferredChain.chain === 'ethereum') {
        recommendations.push({
          category: 'efficiency',
          priority: 'medium',
          recommendation: 'Consider using L2 solutions (Arbitrum, Optimism, Base) for lower fees',
          potentialSavings: 'Up to 90% reduction in gas fees'
        });
      }
    }

    // Payment frequency recommendations
    if (analysisResult.frequency && analysisResult.frequency.detectedFrequency === 'irregular') {
      recommendations.push({
        category: 'planning',
        priority: 'low',
        recommendation: 'Consider establishing a regular payment schedule for better budgeting'
      });
    }

    return recommendations;
  }

  /**
   * Helper: Calculate period covered by history
   */
  calculatePeriodCovered(history) {
    if (history.length === 0) {
      return { start: null, end: null, days: 0 };
    }

    const dates = history.map(h => new Date(h.completedAt));
    const start = new Date(Math.min(...dates));
    const end = new Date(Math.max(...dates));
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));

    return { start, end, days };
  }

  /**
   * Helper: Aggregate by asset
   */
  aggregateByAsset(summary) {
    const totals = {};
    summary.forEach(s => {
      s.totalsByAsset.forEach(asset => {
        totals[asset.asset] = (totals[asset.asset] || 0) + asset.amount;
      });
    });
    return totals;
  }

  /**
   * Helper: Calculate average payment
   */
  calculateAverage(summary) {
    if (summary.length === 0) return 0;
    const total = summary.reduce((sum, s) => sum + (s.totalCost || 0), 0);
    return total / summary.length;
  }

  /**
   * Helper: Group history by month
   */
  groupByMonth(history) {
    const monthly = {};
    history.forEach(request => {
      const date = new Date(request.completedAt);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthly[monthKey]) {
        monthly[monthKey] = { count: 0, totalCost: 0 };
      }

      monthly[monthKey].count++;
      monthly[monthKey].totalCost += request.optimizedRoute?.costs?.total || 0;
    });

    return monthly;
  }

  /**
   * Helper: Calculate total spending
   */
  calculateTotalSpending(history) {
    return history.reduce((sum, request) => {
      return sum + (request.optimizedRoute?.costs?.total || 0);
    }, 0);
  }

  /**
   * Helper: Calculate average monthly spending
   */
  calculateAverageMonthlySpending(monthlyData) {
    const months = Object.keys(monthlyData);
    if (months.length === 0) return 0;

    const total = Object.values(monthlyData).reduce((sum, month) => sum + month.totalCost, 0);
    return total / months.length;
  }

  /**
   * Helper: Calculate trend direction
   */
  calculateTrendDirection(monthlyData) {
    const months = Object.keys(monthlyData).sort();
    if (months.length < 2) return 'stable';

    const recent = monthlyData[months[months.length - 1]].totalCost;
    const previous = monthlyData[months[months.length - 2]].totalCost;

    if (recent > previous * 1.1) return 'increasing';
    if (recent < previous * 0.9) return 'decreasing';
    return 'stable';
  }
}

export default FinancialAnalysisAgent;
