function DamageStatistics() {
  const chartRef = React.useRef(null);
  const chartInstance = React.useRef(null);

  React.useEffect(() => {
    if (chartRef.current) {
      const ctx = chartRef.current.getContext('2d');
      
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }

      const data = {
        labels: ['Physical', 'Expired', 'Contaminated', 'Packaging', 'Other'],
        datasets: [{
          label: 'Damage Reports',
          data: [12, 8, 3, 15, 5],
          backgroundColor: '#ef4444',
          borderWidth: 0
        }]
      };

      chartInstance.current = new ChartJS(ctx, {
        type: 'bar',
        data: data,
        options: {
          responsive: true,
          maintainAspectRatio: false,
          indexAxis: 'y',
          plugins: {
            legend: {
              display: false
            }
          },
          scales: {
            x: {
              beginAtZero: true
            }
          }
        }
      });
    }

    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
    };
  }, []);

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Damage Statistics</h3>
      <div style={{ height: '300px' }}>
        <canvas ref={chartRef}></canvas>
      </div>
    </div>
  );
}