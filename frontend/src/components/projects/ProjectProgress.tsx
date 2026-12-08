interface ProjectProgressProps {
  progress: number;
  label?: string;
}

const ProjectProgress = ({ progress, label }: ProjectProgressProps) => {
  const clampedProgress = Math.min(100, Math.max(0, progress));

  return (
    <div>
      {label && (
        <div className="flex justify-between text-sm mb-1">
          <span className="text-gray-600">{label}</span>
          <span className="font-medium text-gray-800">{clampedProgress}%</span>
        </div>
      )}
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className="bg-primary-500 h-2 rounded-full transition-all"
          style={{ width: `${clampedProgress}%` }}
        />
      </div>
    </div>
  );
};

export default ProjectProgress;
