import { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Alert,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
  Paper,
  Divider,
  Stack
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import AssessmentIcon from '@mui/icons-material/Assessment';
import axiosInstance from '../../../api/axiosInstance';

const numberFormat = (value = 0, fractionDigits = 0) =>
  Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits
  });

const ReportsAnalytics = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const fetchItems = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await axiosInstance.get('/api/inventory/items');
      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.data || [];
      setItems(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load inventory data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const summary = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const onHand = Number(item?.on_hand ?? item?.current_stock ?? 0);
        const reserved = Number(item?.reserved ?? 0);
        const available =
          Number(item?.available ?? item?.available_stock ?? onHand - reserved);
        const value = Number(item?.total_value ?? 0);
        const batchCount = Number(item?.batch_count ?? item?.batches?.length ?? 0);

        acc.totalItems += 1;
        acc.totalBatches += batchCount;
        acc.totalOnHand += onHand;
        acc.totalReserved += reserved;
        acc.totalAvailable += available;
        acc.totalValue += value;
        return acc;
      },
      {
        totalItems: 0,
        totalBatches: 0,
        totalOnHand: 0,
        totalReserved: 0,
        totalAvailable: 0,
        totalValue: 0
      }
    );
  }, [items]);

  const categoryBreakdown = useMemo(() => {
    const breakdownMap = {};
    items.forEach((item) => {
      const key = item.category || 'Uncategorized';
      const onHand = Number(item?.on_hand ?? item?.current_stock ?? 0);
      const value = Number(item?.total_value ?? 0);

      if (!breakdownMap[key]) {
        breakdownMap[key] = { stock: 0, value: 0, items: 0 };
      }
      breakdownMap[key].stock += onHand;
      breakdownMap[key].value += value;
      breakdownMap[key].items += 1;
    });

    return Object.entries(breakdownMap)
      .map(([category, data]) => ({
        category,
        ...data
      }))
      .sort((a, b) => b.value - a.value);
  }, [items]);

  const topItems = useMemo(() => {
    return [...items]
      .map((item) => {
        const onHand = Number(item?.on_hand ?? item?.current_stock ?? 0);
        const reserved = Number(item?.reserved ?? 0);
        const available =
          Number(item?.available ?? item?.available_stock ?? onHand - reserved);
        return {
          id: item.id,
          code: item.item_code,
          name: item.item_name,
          available,
          reserved,
          value: Number(item?.total_value ?? 0)
        };
      })
      .sort((a, b) => b.available - a.available)
      .slice(0, 5);
  }, [items]);

  const handleExport = async () => {
    try {
      setExportError('');
      setExporting(true);
      const response = await axiosInstance.get('/api/inventory/stocks/export', {
        responseType: 'blob'
      });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `inventory_history_${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err.response?.data?.message || 'Failed to export report.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={360}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={fetchItems}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                Total Items
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {summary.totalItems}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                Total Batches
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {summary.totalBatches}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                On Hand Stock
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {numberFormat(summary.totalOnHand)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                Total Value
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                ₱{numberFormat(summary.totalValue, 2)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
                <AssessmentIcon color="primary" />
                <Typography variant="h6">Category Breakdown</Typography>
              </Stack>
              {categoryBreakdown.length === 0 ? (
                <Typography color="text.secondary">
                  No category data available.
                </Typography>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Category</TableCell>
                        <TableCell align="right">Items</TableCell>
                        <TableCell align="right">Stock</TableCell>
                        <TableCell align="right">Value</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {categoryBreakdown.map((row) => (
                        <TableRow key={row.category}>
                          <TableCell>{row.category}</TableCell>
                          <TableCell align="right">{row.items}</TableCell>
                          <TableCell align="right">
                            {numberFormat(row.stock)}
                          </TableCell>
                          <TableCell align="right">
                            ₱{numberFormat(row.value, 2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
                <AssessmentIcon color="secondary" />
                <Typography variant="h6">Top Items by Availability</Typography>
              </Stack>
              {topItems.length === 0 ? (
                <Typography color="text.secondary">
                  No inventory items available.
                </Typography>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Item</TableCell>
                        <TableCell align="right">Available</TableCell>
                        <TableCell align="right">Reserved</TableCell>
                        <TableCell align="right">Value</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {topItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>
                              {item.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {item.code || '—'}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            {numberFormat(item.available)}
                          </TableCell>
                          <TableCell align="right">
                            {numberFormat(item.reserved)}
                          </TableCell>
                          <TableCell align="right">
                            ₱{numberFormat(item.value, 2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card>
        <CardContent>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mb: 2,
              flexWrap: 'wrap',
              gap: 2
            }}
          >
            <Typography variant="h6">Complete Inventory Snapshot</Typography>
            <Box display="flex" alignItems="center" gap={1}>
              {exportError && (
                <Typography variant="body2" color="error">
                  {exportError}
                </Typography>
              )}
              <Button
                variant="contained"
                startIcon={<DownloadIcon />}
                onClick={handleExport}
                disabled={exporting}
              >
                {exporting ? 'Preparing...' : 'Export CSV'}
              </Button>
            </Box>
          </Box>
          <Divider sx={{ mb: 2 }} />
          <TableContainer component={Paper} sx={{ maxHeight: 420 }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Item</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell align="right">On Hand</TableCell>
                  <TableCell align="right">Reserved</TableCell>
                  <TableCell align="right">Available</TableCell>
                  <TableCell align="right">Value</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((item) => {
                  const onHand = Number(item?.on_hand ?? item?.current_stock ?? 0);
                  const reserved = Number(item?.reserved ?? 0);
                  const available =
                    Number(item?.available ?? item?.available_stock ?? onHand - reserved);
                  const value = Number(item?.total_value ?? 0);
                  return (
                    <TableRow key={item.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {item.item_name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {item.item_code || '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>{item.category || 'Uncategorized'}</TableCell>
                      <TableCell align="right">{numberFormat(onHand)}</TableCell>
                      <TableCell align="right">{numberFormat(reserved)}</TableCell>
                      <TableCell align="right">{numberFormat(available)}</TableCell>
                      <TableCell align="right">₱{numberFormat(value, 2)}</TableCell>
                    </TableRow>
                  );
                })}
                {items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center">
                      <Typography color="text.secondary">
                        No inventory data available.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </Box>
  );
};

export default ReportsAnalytics;

