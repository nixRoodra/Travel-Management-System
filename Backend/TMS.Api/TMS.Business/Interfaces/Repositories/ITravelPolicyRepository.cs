using TMS.Business.Entities;

namespace TMS.Business.Interfaces.Repositories
{
    public interface ITravelPolicyRepository
    {
        Task<List<TravelPolicy>> GetApplicablePoliciesAsync(int gradeId,DateTime evaluationDateUtc);
        Task<List<TravelPolicy>> GetAllTravelPoliciesAsync();

        Task<TravelPolicy?> GetTravelPolicyByIdAsync(int policyId);

        Task<TravelPolicy?> GetTravelPolicyForUpdateAsync(int policyId);

        Task<bool> HasRecordedViolationsAsync(int policyId);

        Task<TravelPolicy> CreateTravelPolicyAsync(TravelPolicy travelPolicy);

        Task SaveTravelPolicyChangesAsync();

        Task<bool> HasOverlappingBudgetPolicyAsync(int? gradeId,DateTime effectiveFromUtc,
                DateTime? effectiveToUtc,
                int? excludePolicyId = null);


    }
}
