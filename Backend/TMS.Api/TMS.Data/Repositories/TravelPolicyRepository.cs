using Microsoft.EntityFrameworkCore;
using TMS.Business.Entities;
using TMS.Business.Enums;
using TMS.Business.Interfaces.Repositories;
using TMS.Data.Context;

namespace TMS.Data.Repositories
{
    public class TravelPolicyRepository:ITravelPolicyRepository
    {
        private readonly ApplicationDbContext _context;

        public TravelPolicyRepository(ApplicationDbContext context)
        {
            _context = context;
        }
        
        public async Task<List<TravelPolicy>> GetApplicablePoliciesAsync(int gradeId, DateTime evaluationDateUtc)
        {
            return await _context.TravelPolicies
                .Where(policy=> 
                                policy.IsActive &&
                                policy.EffectiveFromUtc <= evaluationDateUtc &&
                                (policy.EffectiveToUtc == null || policy.EffectiveToUtc >= evaluationDateUtc) &&
                                (policy.GradeId== null || policy.GradeId== gradeId))
                        .ToListAsync();
        }
        public async Task<List<TravelPolicy>> GetAllTravelPoliciesAsync()
        {
            return await _context.TravelPolicies
                .AsNoTracking()
                .Include(p => p.Grade)
                .OrderBy(p => p.PolicyType)
                .ThenBy(p => p.GradeId)
                .ToListAsync();
        }

        public async Task<TravelPolicy?> GetTravelPolicyByIdAsync(int policyId)
        {
            return await _context.TravelPolicies
                .AsNoTracking()
                .Include(p => p.Grade)
                .FirstOrDefaultAsync(p => p.Id == policyId);
        }

        public async Task<TravelPolicy?> GetTravelPolicyForUpdateAsync(int policyId)
        {
            return await _context.TravelPolicies
                .FirstOrDefaultAsync(p => p.Id == policyId);
        }

        public async Task<bool> HasRecordedViolationsAsync(int policyId)
        {
            return await _context.TravelRequestPolicyViolations
                .AnyAsync(v => v.TravelPolicyId == policyId);
        }
        public async Task<TravelPolicy> CreateTravelPolicyAsync(
    TravelPolicy travelPolicy)
        {
            _context.TravelPolicies.Add(travelPolicy);

            await _context.SaveChangesAsync();

            return await GetTravelPolicyByIdAsync(travelPolicy.Id)
                ?? throw new InvalidOperationException(
                    "Created travel policy could not be retrieved.");
        }

        public async Task SaveTravelPolicyChangesAsync()
        {
            await _context.SaveChangesAsync();
        }

        public async Task<bool> HasOverlappingBudgetPolicyAsync(int? gradeId,
                DateTime effectiveFromUtc,
                DateTime? effectiveToUtc,
                 int? excludePolicyId = null)
        {
            return await _context.TravelPolicies.AnyAsync(policy =>
                policy.IsActive &&
                policy.Id != excludePolicyId &&
                policy.PolicyType == TravelPolicyType.MaxEstimatedCost &&
                policy.GradeId == gradeId &&
                (!effectiveToUtc.HasValue ||
                    policy.EffectiveFromUtc <= effectiveToUtc.Value) &&
                (!policy.EffectiveToUtc.HasValue ||
                    policy.EffectiveToUtc.Value >= effectiveFromUtc));
        }

    }
}
