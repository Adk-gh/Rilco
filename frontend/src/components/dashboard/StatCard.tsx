import { IonIcon } from '@ionic/react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: string;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  color?: string;
}

const StatCard = ({ title, value, icon, change, changeType = 'neutral', color = 'primary' }: StatCardProps) => {
  const changeColor = changeType === 'positive' ? 'text-green-600' : changeType === 'negative' ? 'text-red-600' : 'text-gray-500';

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-800 mt-1">{value}</p>
          {change && <p className={`text-xs mt-2 ${changeColor}`}>{change}</p>}
        </div>
        <div className={`p-3 rounded-lg bg-${color}-100`}>
          <IonIcon icon={icon} className={`text-2xl text-${color}-600`} />
        </div>
      </div>
    </div>
  );
};

export default StatCard;
