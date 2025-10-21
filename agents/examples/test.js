/**
 * Test Script for ASI Payroll Agent System
 * Demonstrates the complete workflow from request to completion
 */

import PayrollAgentSystem from '../index.js';

async function runTests() {
  console.log('=== ASI Payroll Agent System Test Suite ===\n');

  // Initialize the system
  const system = new PayrollAgentSystem();

  // IMPORTANT: In production, you must provide real treasury balances from on-chain data
  // This is test data for demonstration purposes only
  const testTreasuryBalances = {
    ethereum: {
      ETH: 100,
      USDC: 500000,
      USDT: 300000
    },
    arbitrum: {
      ETH: 50,
      USDC: 200000,
      USDT: 150000
    },
    polygon: {
      MATIC: 10000,
      USDC: 150000,
      USDT: 100000
    },
    base: {
      ETH: 30,
      USDC: 100000,
      USDT: 50000
    },
    optimism: {
      ETH: 40,
      USDC: 180000,
      USDT: 120000
    }
  };

  await system.initialize(testTreasuryBalances);

  console.log('\n✓ System initialized with test treasury data\n');

  // Test 1: Submit a payroll request
  console.log('TEST 1: Employee Payroll Request');
  console.log('----------------------------------');

  const request1 = await system.processPayrollRequest({
    naturalLanguage: "I want my paycheck to be 50% ETH and 50% USDC",
    recipientAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb4",
    totalAmount: 5000,
    employeeId: "EMP-001"
  });

  console.log('Request submitted:', request1.requestId);
  console.log('Status:', request1.summary.status);
  console.log('\n');

  // Test 2: Submit another request
  console.log('TEST 2: Another Employee Request');
  console.log('----------------------------------');

  const request2 = await system.processPayrollRequest({
    paymentSplit: [
      { asset: 'ETH', percentage: 30 },
      { asset: 'USDC', percentage: 40 },
      { asset: 'USDT', percentage: 30 }
    ],
    recipientAddress: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    totalAmount: 8000,
    employeeId: "EMP-002"
  });

  console.log('Request submitted:', request2.requestId);
  console.log('\n');

  // Test 3: Check pending requests
  console.log('TEST 3: Financial Department - View Pending Requests');
  console.log('-----------------------------------------------------');

  const pending = system.getPendingRequests();
  console.log(`Found ${pending.length} pending requests:`);
  pending.forEach(req => {
    console.log(`  - ${req.requestId}: ${req.jsonPayload.employee.id}`);
  });
  console.log('\n');

  // Test 4: Check status of first request
  console.log('TEST 4: Check Request Status');
  console.log('-----------------------------');

  const status1 = await system.checkStatus(request1.requestId);
  console.log('Request ID:', status1.requestId);
  console.log('Status:', status1.status);
  console.log('Description:', status1.statusDescription);
  console.log('Next Action:', status1.nextAction);
  console.log('\n');

  // Test 5: Approve first request
  console.log('TEST 5: Financial Department - Approve Request');
  console.log('-----------------------------------------------');

  const approval1 = await system.approveRequest(request1.requestId, true);
  console.log('Approval result:', approval1.status);
  console.log('Message:', approval1.message);
  if (approval1.details) {
    console.log('Route optimization:');
    console.log('  - Steps:', approval1.details.executionPlan.totalSteps);
    console.log('  - Estimated time:', approval1.details.executionPlan.estimatedTotalTime, 'seconds');
    console.log('  - Cost savings:', approval1.details.costAnalysis.savingsPercentage.toFixed(2) + '%');
  }
  console.log('\n');

  // Test 6: Approve second request (to demonstrate batching)
  console.log('TEST 6: Approve Second Request');
  console.log('-------------------------------');

  const approval2 = await system.approveRequest(request2.requestId, true);
  console.log('Approval result:', approval2.status);
  console.log('\n');

  // Test 7: Check updated status
  console.log('TEST 7: Check Updated Status');
  console.log('-----------------------------');

  const statusUpdated = await system.checkStatus(request1.requestId);
  console.log('Request ID:', statusUpdated.requestId);
  console.log('Status:', statusUpdated.status);
  console.log('\nTimeline:');
  statusUpdated.timeline.forEach(event => {
    console.log(`  [${new Date(event.timestamp).toLocaleString()}] ${event.event}`);
  });
  console.log('\n');

  // Test 8: Financial Analysis
  console.log('TEST 8: Financial Analysis');
  console.log('--------------------------');

  const analysis = await system.getAnalysis(
    'EMP-001',
    'Give me analysis of my previous 5 payrolls'
  );

  console.log('Analysis type:', analysis.analysisType);
  console.log('Period covered:', analysis.periodCovered.days, 'days');
  if (analysis.analysis.payrolls) {
    console.log('Payroll count:', analysis.analysis.payrollCount);
  }
  if (analysis.insights.length > 0) {
    console.log('\nInsights:');
    analysis.insights.forEach(insight => {
      console.log(`  - [${insight.severity}] ${insight.message}`);
    });
  }
  if (analysis.recommendations.length > 0) {
    console.log('\nRecommendations:');
    analysis.recommendations.forEach(rec => {
      console.log(`  - [${rec.priority}] ${rec.recommendation}`);
    });
  }
  console.log('\n');

  // Test 9: System Health
  console.log('TEST 9: System Health Check');
  console.log('----------------------------');

  const health = system.getSystemHealth();
  console.log('Initialized:', health.initialized);
  console.log('Total requests:', health.totalRequests);
  console.log('Pending requests:', health.pendingRequests);
  console.log('\nAgent Status:');
  health.agents.forEach(agent => {
    console.log(`  - ${agent.name}: ${agent.status} (errors: ${agent.errorCount})`);
  });
  console.log('\n');

  // Test 10: Reject a request
  console.log('TEST 10: Financial Department - Reject Request');
  console.log('-----------------------------------------------');

  const request3 = await system.processPayrollRequest({
    naturalLanguage: "100% ETH payment",
    recipientAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    totalAmount: 3000,
    employeeId: "EMP-003"
  });

  const rejection = await system.approveRequest(request3.requestId, false);
  console.log('Rejection result:', rejection.status);
  console.log('Message:', rejection.message);
  console.log('\n');

  console.log('=== All Tests Completed Successfully ===');
}

// Run tests
runTests().catch(error => {
  console.error('Test failed:', error);
  process.exit(1);
});
