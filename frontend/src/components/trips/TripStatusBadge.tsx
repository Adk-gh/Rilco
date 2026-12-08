import Badge from '../common/Badge';

interface TripStatusBadgeProps {
  status: string;
}

const statusColors: Record<string, 'green' | 'red' | 'yellow' | 'blue' | 'gray'> = {
  completed: 'green',
  cancelled: 'red',
  scheduled: 'blue',
  in_progress: 'yellow',
};

const TripStatusBadge = ({ status }: TripStatusBadgeProps) => {
  const display = status.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  return <Badge text={display} color={statusColors[status] || 'gray'} />;
};

export default TripStatusBadge;
