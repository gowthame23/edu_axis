import { X } from 'lucide-react';

export default function AdminFeeFormModal({
  showFeeForm,
  setShowFeeForm,
  resetFeeForm,
  handleFeeFormSubmit,
  handleCreateFee,
  registerFee,
  feeErrors,
  feeAppliesTo,
  feeGrades,
  setFeeValue,
}) {
  return (
    <>
      {showFeeForm && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setShowFeeForm(false);
                resetFeeForm();
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="p-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-6">
                Set New Fee
              </h2>
              <form
                onSubmit={handleFeeFormSubmit(handleCreateFee)}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Fee Title
                  </label>
                  <input
                    type="text"
                    {...registerFee('title')}
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                      feeErrors.title ? 'border-red-500' : 'border-slate-300'
                    }`}
                    placeholder="e.g., Tuition Fee - Fall 2025"
                  />
                  {feeErrors.title && (
                    <p className="mt-1 text-sm text-red-600">
                      {feeErrors.title.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Amount ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    {...registerFee('amount')}
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                      feeErrors.amount ? 'border-red-500' : 'border-slate-300'
                    }`}
                    placeholder="5000"
                  />
                  {feeErrors.amount && (
                    <p className="mt-1 text-sm text-red-600">
                      {feeErrors.amount.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Description
                  </label>
                  <textarea
                    {...registerFee('description')}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    rows="3"
                    placeholder="Optional description"
                  />
                  {feeErrors.description && (
                    <p className="mt-1 text-sm text-red-600">
                      {feeErrors.description.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    {...registerFee('dueDate')}
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                      feeErrors.dueDate ? 'border-red-500' : 'border-slate-300'
                    }`}
                  />
                  {feeErrors.dueDate && (
                    <p className="mt-1 text-sm text-red-600">
                      {feeErrors.dueDate.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Semester
                  </label>
                  <select
                    {...registerFee('semester')}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="Annual">Annual</option>
                    <option value="Fall">Fall</option>
                    <option value="Spring">Spring</option>
                    <option value="Summer">Summer</option>
                  </select>
                  {feeErrors.semester && (
                    <p className="mt-1 text-sm text-red-600">
                      {feeErrors.semester.message}
                    </p>
                  )}
                </div>

                {/* Applies To: All vs Grade-specific */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Applies To
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFeeValue('appliesTo', 'all');
                        setFeeValue('grades', []);
                      }}
                      className={`py-2 px-4 rounded-lg font-medium transition-all ${feeAppliesTo === 'all' ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                    >
                      All Students
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeeValue('appliesTo', 'grade-specific')}
                      className={`py-2 px-4 rounded-lg font-medium transition-all ${feeAppliesTo === 'grade-specific' ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                    >
                      Specific Grades
                    </button>
                  </div>
                  {feeErrors.appliesTo && (
                    <p className="mt-1 text-sm text-red-600">
                      {feeErrors.appliesTo.message}
                    </p>
                  )}
                </div>

                {/* Grade multi-select when grade-specific */}
                {feeAppliesTo === 'grade-specific' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Select Grades
                    </label>
                    <div className="grid grid-cols-6 gap-2">
                      {[...Array(12)].map((_, i) => {
                        const g = String(i + 1);
                        const selected = feeGrades.includes(g);
                        return (
                          <button
                            type="button"
                            key={g}
                            onClick={() => {
                              const grades = selected
                                ? feeGrades.filter((x) => x !== g)
                                : [...feeGrades, g];
                              setFeeValue('grades', grades);
                            }}
                            className={`text-sm py-2 rounded border ${selected ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}`}
                          >
                            {g}
                          </button>
                        );
                      })}
                    </div>
                    {feeErrors.grades && (
                      <p className="mt-1 text-sm text-red-600">
                        {feeErrors.grades.message}
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-purple-600 text-white py-3 rounded-lg hover:bg-purple-700 transition-colors font-medium"
                >
                  Create Fee
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
