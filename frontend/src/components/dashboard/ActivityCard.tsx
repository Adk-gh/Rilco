interface Activity {
  id: string;
  description: string;
  timestamp: string;
  type: string;
}

interface ActivityCardProps {
  activities: Activity[];
}

const ActivityCard = ({ activities }: ActivityCardProps) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Activity</h3>
      <div className="space-y-4">
        {activities.length === 0 ? (
          <p className="text-gray-400 text-sm">No recent activity</p>
        ) : (
          activities.map((activity) => (
            <div key={activity.id} className="flex items-start gap-3 border-b border-gray-50 pb-3">
              <div className="w-2 h-2 mt-2 rounded-full bg-primary-400" />
              <div>
                <p className="text-sm text-gray-700">{activity.description}</p>
                <p className="text-xs text-gray-400 mt-1">{activity.timestamp}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ActivityCard;
