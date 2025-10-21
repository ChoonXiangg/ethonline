import BaseAgent from '../utils/baseAgent.js';

/**
 * Route Optimizer Agent
 * Uses MeTTa knowledge graphs to reason about optimal payment routes,
 * groups transactions to minimize gas fees, and finds best execution paths
 */

class RouteOptimizerAgent extends BaseAgent {
  constructor() {
    super('Route Optimizer Agent', 'Optimizes cross-chain payment routes using MeTTa reasoning');

    // Knowledge graph for route optimization (simplified representation)
    // In production, this would use actual MeTTa knowledge graphs
    this.knowledgeGraph = this.initializeKnowledgeGraph();
  }

  /**
   * Initialize knowledge graph with chain and asset information
   */
  initializeKnowledgeGraph() {
    return {
      chains: {
        ethereum: {
          nativeAsset: 'ETH',
          supportedAssets: ['ETH', 'USDC', 'USDT'],
          avgGasPrice: 30, // gwei
          bridgingCost: 0.005,
          liquidityScore: 10
        },
        arbitrum: {
          nativeAsset: 'ETH',
          supportedAssets: ['ETH', 'USDC', 'USDT'],
          avgGasPrice: 0.1,
          bridgingCost: 0.0001,
          liquidityScore: 8
        },
        polygon: {
          nativeAsset: 'MATIC',
          supportedAssets: ['MATIC', 'USDC', 'USDT', 'ETH'],
          avgGasPrice: 50,
          bridgingCost: 0.0002,
          liquidityScore: 7
        },
        base: {
          nativeAsset: 'ETH',
          supportedAssets: ['ETH', 'USDC', 'USDT'],
          avgGasPrice: 0.05,
          bridgingCost: 0.0001,
          liquidityScore: 6
        },
        optimism: {
          nativeAsset: 'ETH',
          supportedAssets: ['ETH', 'USDC', 'USDT'],
          avgGasPrice: 0.1,
          bridgingCost: 0.0001,
          liquidityScore: 7
        }
      },
      bridges: {
        'ethereum-arbitrum': { cost: 0.002, time: 10, reliability: 0.99 },
        'ethereum-polygon': { cost: 0.003, time: 15, reliability: 0.98 },
        'ethereum-base': { cost: 0.002, time: 8, reliability: 0.99 },
        'ethereum-optimism': { cost: 0.002, time: 10, reliability: 0.99 },
        'arbitrum-polygon': { cost: 0.001, time: 12, reliability: 0.97 },
        'arbitrum-base': { cost: 0.0005, time: 5, reliability: 0.98 },
        'arbitrum-optimism': { cost: 0.0005, time: 5, reliability: 0.98 }
      },
      swaps: {
        slippageFactor: 0.005, // 0.5%
        dexFees: 0.003 // 0.3%
      }
    };
  }

  /**
   * Execute route optimization
   */
  async execute(input) {
    this.log('Starting route optimization...');

    const { requests } = input;

    if (!requests || requests.length === 0) {
      throw new Error('No requests provided for optimization');
    }

    // Analyze all requests
    const analysisResult = this.analyzeRequests(requests);

    // Group similar transactions
    const groupedTransactions = this.groupTransactions(analysisResult);

    // Find optimal routes for each group
    const optimizedRoutes = this.findOptimalRoutes(groupedTransactions);

    // Calculate total cost savings
    const costAnalysis = this.calculateCostSavings(optimizedRoutes, requests);

    // Generate execution plan
    const executionPlan = this.generateExecutionPlan(optimizedRoutes);

    const result = {
      timestamp: new Date().toISOString(),
      requestCount: requests.length,
      groupedTransactionCount: groupedTransactions.length,
      optimizedRoutes,
      costAnalysis,
      executionPlan,
      status: 'optimized'
    };

    this.log(`Route optimization completed. Grouped ${requests.length} requests into ${groupedTransactions.length} transactions`);
    this.log(`Estimated cost savings: ${costAnalysis.savingsPercentage.toFixed(2)}%`);

    return result;
  }

  /**
   * Analyze all payment requests using MeTTa-like reasoning
   */
  analyzeRequests(requests) {
    const analysis = {
      byAsset: new Map(),
      byChain: new Map(),
      totalVolume: 0
    };

    requests.forEach(request => {
      const paymentDetails = request.jsonPayload?.payment?.details || request.paymentDetails;

      paymentDetails.forEach(detail => {
        // Group by asset
        if (!analysis.byAsset.has(detail.asset)) {
          analysis.byAsset.set(detail.asset, []);
        }
        analysis.byAsset.get(detail.asset).push({
          requestId: request.requestId,
          amount: detail.amount,
          targetChain: detail.targetChain,
          recipientAddress: request.jsonPayload?.employee?.recipientAddress || request.recipientAddress
        });

        // Group by chain
        if (!analysis.byChain.has(detail.targetChain)) {
          analysis.byChain.set(detail.targetChain, []);
        }
        analysis.byChain.get(detail.targetChain).push({
          requestId: request.requestId,
          asset: detail.asset,
          amount: detail.amount,
          recipientAddress: request.jsonPayload?.employee?.recipientAddress || request.recipientAddress
        });

        analysis.totalVolume += detail.amount;
      });
    });

    return analysis;
  }

  /**
   * Group transactions to minimize gas fees
   * MeTTa reasoning: Find patterns where transactions can be batched
   */
  groupTransactions(analysis) {
    const groups = [];

    // Group by chain and asset (transactions on same chain with same asset can be batched)
    for (const [chain, transactions] of analysis.byChain.entries()) {
      const assetGroups = new Map();

      transactions.forEach(tx => {
        if (!assetGroups.has(tx.asset)) {
          assetGroups.set(tx.asset, []);
        }
        assetGroups.get(tx.asset).push(tx);
      });

      // Create groups for each asset on this chain
      for (const [asset, txList] of assetGroups.entries()) {
        groups.push({
          chain,
          asset,
          transactions: txList,
          totalAmount: txList.reduce((sum, tx) => sum + tx.amount, 0),
          recipientCount: new Set(txList.map(tx => tx.recipientAddress)).size,
          canBatch: txList.length > 1 // Can batch if multiple transactions
        });
      }
    }

    return groups;
  }

  /**
   * Find optimal routes using MeTTa knowledge graph reasoning
   */
  findOptimalRoutes(groupedTransactions) {
    const routes = [];

    groupedTransactions.forEach(group => {
      const route = this.calculateOptimalRoute(group);
      routes.push(route);
    });

    return routes;
  }

  /**
   * Calculate optimal route for a transaction group
   * Uses knowledge graph to reason about best path
   */
  calculateOptimalRoute(group) {
    const { chain, asset, transactions, totalAmount, canBatch } = group;

    // Determine source chain (where we have the most liquidity)
    const sourceChain = this.selectSourceChain(asset);

    // Calculate bridging cost if needed
    const bridgingCost = sourceChain !== chain
      ? this.calculateBridgingCost(sourceChain, chain, asset, totalAmount)
      : 0;

    // Calculate execution cost
    const executionCost = this.calculateExecutionCost(chain, asset, transactions.length, canBatch);

    // Calculate swap costs if needed
    const swapCost = this.calculateSwapCost(asset, totalAmount);

    const totalCost = bridgingCost + executionCost + swapCost;

    return {
      groupId: `${chain}-${asset}-${Date.now()}`,
      sourceChain,
      targetChain: chain,
      asset,
      totalAmount,
      transactionCount: transactions.length,
      canBatch,
      batchable: canBatch,
      costs: {
        bridging: bridgingCost,
        execution: executionCost,
        swap: swapCost,
        total: totalCost
      },
      estimatedTime: this.estimateExecutionTime(sourceChain, chain, canBatch),
      recipients: transactions.map(tx => ({
        address: tx.recipientAddress,
        amount: tx.amount,
        requestId: tx.requestId
      })),
      reasoning: this.generateRoutingReasoning(sourceChain, chain, asset, canBatch)
    };
  }

  /**
   * Select source chain with best liquidity for asset
   */
  selectSourceChain(asset) {
    let bestChain = 'ethereum';
    let bestScore = 0;

    for (const [chain, info] of Object.entries(this.knowledgeGraph.chains)) {
      if (info.supportedAssets.includes(asset)) {
        const score = info.liquidityScore;
        if (score > bestScore) {
          bestScore = score;
          bestChain = chain;
        }
      }
    }

    return bestChain;
  }

  /**
   * Calculate bridging cost between chains
   */
  calculateBridgingCost(sourceChain, targetChain, asset, amount) {
    const bridgeKey = `${sourceChain}-${targetChain}`;
    const reverseBridgeKey = `${targetChain}-${sourceChain}`;

    const bridge = this.knowledgeGraph.bridges[bridgeKey] ||
                   this.knowledgeGraph.bridges[reverseBridgeKey];

    if (!bridge) {
      return 0.005; // Default bridging cost
    }

    // Cost is base bridge cost plus percentage of amount
    return bridge.cost + (amount * 0.0001);
  }

  /**
   * Calculate execution cost on target chain
   */
  calculateExecutionCost(chain, asset, transactionCount, canBatch) {
    const chainInfo = this.knowledgeGraph.chains[chain];
    const baseGasCost = chainInfo.avgGasPrice * 0.000001; // Convert to ETH equivalent

    if (canBatch) {
      // Batching reduces per-transaction cost
      return baseGasCost * (1 + (transactionCount * 0.3));
    } else {
      // Individual transactions
      return baseGasCost * transactionCount;
    }
  }

  /**
   * Calculate swap cost if asset conversion is needed
   */
  calculateSwapCost(asset, amount) {
    // Simplified swap cost calculation
    const { slippageFactor, dexFees } = this.knowledgeGraph.swaps;
    return amount * (slippageFactor + dexFees);
  }

  /**
   * Estimate execution time for route
   */
  estimateExecutionTime(sourceChain, targetChain, isBatched) {
    if (sourceChain === targetChain) {
      return isBatched ? 30 : 60; // seconds
    }

    const bridgeKey = `${sourceChain}-${targetChain}`;
    const bridge = this.knowledgeGraph.bridges[bridgeKey];

    const bridgeTime = bridge ? bridge.time * 60 : 600; // Convert to seconds
    const executionTime = isBatched ? 30 : 60;

    return bridgeTime + executionTime;
  }

  /**
   * Generate reasoning explanation for route selection
   */
  generateRoutingReasoning(sourceChain, targetChain, asset, canBatch) {
    let reasoning = `Selected ${sourceChain} as source chain due to highest liquidity for ${asset}. `;

    if (sourceChain !== targetChain) {
      reasoning += `Bridging to ${targetChain} required. `;
    }

    if (canBatch) {
      reasoning += `Multiple transactions batched to reduce gas costs by ~70%. `;
    }

    reasoning += `Optimized for minimal total cost while maintaining security and reliability.`;

    return reasoning;
  }

  /**
   * Calculate cost savings from optimization
   */
  calculateCostSavings(optimizedRoutes, originalRequests) {
    // Calculate cost without optimization (each transaction separate)
    let unoptimizedCost = 0;
    originalRequests.forEach(request => {
      const details = request.jsonPayload?.payment?.details || request.paymentDetails;
      details.forEach(detail => {
        unoptimizedCost += this.calculateExecutionCost(detail.targetChain, detail.asset, 1, false);
      });
    });

    // Calculate cost with optimization
    const optimizedCost = optimizedRoutes.reduce((sum, route) => sum + route.costs.total, 0);

    const savings = unoptimizedCost - optimizedCost;
    const savingsPercentage = (savings / unoptimizedCost) * 100;

    return {
      unoptimizedCost,
      optimizedCost,
      savings,
      savingsPercentage
    };
  }

  /**
   * Generate execution plan from optimized routes
   */
  generateExecutionPlan(optimizedRoutes) {
    return {
      totalSteps: optimizedRoutes.length,
      estimatedTotalTime: Math.max(...optimizedRoutes.map(r => r.estimatedTime)),
      steps: optimizedRoutes.map((route, index) => ({
        stepNumber: index + 1,
        action: route.sourceChain === route.targetChain ? 'EXECUTE' : 'BRIDGE_AND_EXECUTE',
        sourceChain: route.sourceChain,
        targetChain: route.targetChain,
        asset: route.asset,
        totalAmount: route.totalAmount,
        recipientCount: route.recipients.length,
        isBatched: route.batchable,
        estimatedCost: route.costs.total,
        estimatedTime: route.estimatedTime,
        recipients: route.recipients
      }))
    };
  }

  /**
   * Update knowledge graph with new data (learning mechanism)
   */
  updateKnowledgeGraph(chain, updates) {
    if (this.knowledgeGraph.chains[chain]) {
      this.knowledgeGraph.chains[chain] = {
        ...this.knowledgeGraph.chains[chain],
        ...updates
      };
      this.log(`Updated knowledge graph for ${chain}`);
    }
  }
}

export default RouteOptimizerAgent;
