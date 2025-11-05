function RecentActivity() {
  try {
    const activities = [
      { type: 'stock_in', item: 'Medical Supplies', quantity: 500, user: 'John Doe', time: '2 hours ago', status: 'completed' },
      { type: 'distribution', item: 'Surgical Masks', quantity: 200, user: 'Jane Smith', time: '5 hours ago', status: 'pending' },
      { type: 'stock_out', item: 'Hand Sanitizer', quantity: 150, user: 'Mike Johnson', time: '1 day ago', status: 'approved' }
    ];

    const typeIcons = {
      stock_in: 'arrow-down-circle',
      stock_out: 'arrow-up-circle',
      distribution: 'truck'
    };

    const statusBadges = {
      completed: 'badge-success',
      pending: 'badge-warning',
      approved: 'badge-info'
    };

    return (
      <div className="card" data-name="recent-activity" data-file="components/RecentActivity.js">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
        <div className="space-y-4">
          {activities.map((activity, index) => (
            <div key={index} className="flex items-start space-x-4 p-3 hover:bg-gray-50 rounded-lg transition-colors">
              <div className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-100">
                <div className={`icon-${typeIcons[activity.type]} text-lg text-gray-600`}></div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">{activity.item}</p>
                <p className="text-xs text-gray-500">Qty: {activity.quantity} • By {activity.user}</p>
                <p className="text-xs text-gray-400 mt-1">{activity.time}</p>
              </div>
              <span className={`badge ${statusBadges[activity.status]}`}>
                {activity.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  } catch (error) {
    console.error('RecentActivity component error:', error);
    return null;
  }
}