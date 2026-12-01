using TMS.Business.Enums;

namespace TMS.Api.DTOs.TravelPolicies
{
    public class TravelPolicyResponseDto
    {
        public int Id { get; set; }

        public string Name { get; set; } = string.Empty;

        public TravelPolicyType PolicyType { get; set; }

        public decimal? NumericValue { get; set; }

        public FlightClass? FlightClass { get; set; }

        public TrainClass? TrainClass { get; set; }

        public string Description { get; set; } = string.Empty;

        public int? GradeId { get; set; }

        public string? GradeName { get; set; }

        public bool IsActive { get; set; }

        public DateTime EffectiveFromUtc { get; set; }

        public DateTime? EffectiveToUtc { get; set; }
    }
}