interface AttendanceSummaryProps {
  present: number;
  absent: number;
  late: number;
  onLeave: number;
}

const AttendanceSummary = ({ present, absent, late, onLeave }: AttendanceSummaryProps) => {
  const total = present + absent + late + onLeave;
  const presentPercent = total > 0 ? (present / total) * 100 : 0;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Today's Attendance</h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="text-center p-3 bg-green-50 rounded-lg">
          <p className="text-2xl font-bold text-green-600">{present}</p>
          <p className="text-xs text-green-700">Present</p>
        </div>
        <div className="text-center p-3 bg-red-50 rounded-lg">
          <p className="text-2xl font-bold text-red-600">{absent}</p>
          <p className="text-xs text-red-700">Absent</p>
        </div>
        <div className="text-center p-3 bg-yellow-50 rounded-lg">
          <p className="text-2xl font-bold text-yellow-600">{late}</p>
          <p className="text-xs text-yellow-700">Late</p>
        </div>
        <div className="text-center p-3 bg-blue-50 rounded-lg">
          <p className="text-2xl font-bold text-blue-600">{onLeave}</p>
          <p className="text-xs text-blue-700">On Leave</p>
        </div>
      </div>
      <div className="mt-4">
        <div className="flex justify-between text-sm text-gray-500 mb-1">
          <span>Attendance Rate</span>
          <span>{presentPercent.toFixed(1)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div className="bg-green-500 h-2 rounded-full" style={{ width: `${presentPercent}%` }} />
        </div>
      </div>
    </div>
  );
};

export default AttendanceSummary;
