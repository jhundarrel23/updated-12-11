/* eslint-disable no-unused-vars */
import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation, useNavigate } from 'react-router-dom';
import PageHeader from './PageHeader';
import PageTitleWrapper from 'src/components/PageTitleWrapper';
import { Grid, Container, Box, Typography, Button } from '@mui/material';
import Footer from 'src/components/Footer';

import Dashboard from './Dashboard';
import ItemList from './ItemList';
import TransactionHistoryTable from './TransactionHistoryTable';
import useHistoryList from './useHistoryList';
import StockRoomVerification from './stock-room-verification';
import SummaryReports from './reports/SummaryReports';

const TAB_VIEW_MAP = {
  0: 'dashboard',
  1: 'items',
  2: 'history',
  3: 'verification',
  4: 'reports'
};

const VIEW_TAB_MAP = Object.entries(TAB_VIEW_MAP).reduce((acc, [tab, view]) => {
  acc[view] = Number(tab);
  return acc;
}, {});

const TransactionHistory = () => {
  const { historyData, loading, error, refreshHistory } = useHistoryList();

  if (error) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography color="error" variant="h6" gutterBottom>
          Error loading transaction history
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          {error}
        </Typography>
        <Button onClick={refreshHistory} variant="outlined">
          Try Again
        </Button>
      </Box>
    );
  }

  return (
    <TransactionHistoryTable 
      stocks={historyData}
      loading={loading}
      onRefresh={refreshHistory}
    />
  );
};

function InventoryManagement() {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const view = params.get('view');
    const derivedTab = VIEW_TAB_MAP[view] ?? 0;
    setActiveTab(derivedTab);
  }, [location.search]);

  const handleTabChange = (tabIndex) => {
    setActiveTab(tabIndex);
    const params = new URLSearchParams(location.search);
    params.set('view', TAB_VIEW_MAP[tabIndex] ?? 'dashboard');
    navigate(`/coordinator/inventory-management?${params.toString()}`, { replace: true });
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 0:
        return <Dashboard onTabChange={handleTabChange} />;
      case 1:
        return <ItemList />;
      case 2:
        return <TransactionHistory />;
      case 3:
        return <StockRoomVerification />;
      case 4:
        return <SummaryReports />;
      default:
        return <Dashboard onTabChange={handleTabChange} />;
    }
  };

  return (
    <>
      <Helmet>
        <title>Agricultural Inventory Management</title>
      </Helmet>
      <PageTitleWrapper>
        <PageHeader activeTab={activeTab} onTabChange={handleTabChange} />
      </PageTitleWrapper>
      <Container maxWidth={activeTab === 4 ? "xl" : "lg"}>
        <Grid container spacing={3}>
          <Grid item xs={12}>
            {renderTabContent()}
          </Grid>
        </Grid>
      </Container>
      <Footer />
    </>
  );
}

export default InventoryManagement;