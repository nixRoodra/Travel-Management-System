using TMS.Business.Entities;
using TMS.Business.Models.TravelPolicies;

namespace TMS.Business.Interfaces.Services
{
    public interface ITravelPolicyManagementService
    {
        Task<TravelPolicy> CreateTravelPolicyAsync(
            CreateTravelPolicyCommand command);

        Task<List<TravelPolicy>> GetAllTravelPoliciesAsync();

        Task<TravelPolicy?> GetTravelPolicyByIdAsync(int policyId);

        Task<TravelPolicy?> UpdateTravelPolicyAsync(int policyId,UpdateTravelPolicyCommand command);

        Task<TravelPolicy?> UpdateTravelPolicyStatusAsync(int policyId,bool isActive);
    }
}