using TMS.Business.Entities;
using TMS.Business.Enums;
using TMS.Business.Interfaces.Repositories;
using TMS.Business.Interfaces.Services;
using TMS.Business.Models.TravelPolicies;

namespace TMS.Business.Services
{
    public class TravelPolicyManagementService : ITravelPolicyManagementService
    {
        private readonly ITravelPolicyRepository _travelPolicyRepository;
        private readonly IEmployeeRepository _employeeRepository;

        public TravelPolicyManagementService(
            ITravelPolicyRepository travelPolicyRepository,
            IEmployeeRepository employeeRepository)
        {
            _travelPolicyRepository = travelPolicyRepository;
            _employeeRepository = employeeRepository;
        }

        public async Task<TravelPolicy> CreateTravelPolicyAsync(CreateTravelPolicyCommand command)
        {
            NormalizeCommand(command);

            ValidatePolicyDetails(command);

            await ValidateGradeAsync(command.GradeId);

            await ValidateBudgetPolicyOverlapAsync(command);

            var travelPolicy = new TravelPolicy
            {
                Name = command.Name,
                PolicyType = command.PolicyType,
                NumericValue = command.NumericValue,
                FlightClass = command.FlightClass,
                TrainClass = command.TrainClass,
                Description = command.Description,
                GradeId = command.GradeId,
                IsActive = true,
                EffectiveFromUtc = command.EffectiveFromUtc,
                EffectiveToUtc = command.EffectiveToUtc
            };

            return await _travelPolicyRepository
                .CreateTravelPolicyAsync(travelPolicy);
        }


        private static void NormalizeCommand(CreateTravelPolicyCommand command)
        {
            command.Name = command.Name.Trim();
            command.Description = command.Description.Trim();
        }


        private static void ValidatePolicyDetails(CreateTravelPolicyCommand command)
        {
            if (string.IsNullOrWhiteSpace(command.Name) ||
                command.Name.Length > 100)
            {
                throw new ArgumentException(
                    "Policy name is required and cannot exceed 100 characters.");
            }

            if (string.IsNullOrWhiteSpace(command.Description) ||
                command.Description.Length > 500)
            {
                throw new ArgumentException(
                    "Policy description is required and cannot exceed 500 characters.");
            }

            if (!Enum.IsDefined(typeof(TravelPolicyType), command.PolicyType))
            {
                throw new ArgumentException("Invalid travel policy type.");
            }

            if (command.EffectiveToUtc.HasValue &&
                command.EffectiveToUtc.Value < command.EffectiveFromUtc)
            {
                throw new ArgumentException(
                    "Policy expiration date cannot be earlier than its effective date.");
            }

            switch (command.PolicyType)
            {
                case TravelPolicyType.MaxEstimatedCost:

                    if (!command.NumericValue.HasValue ||
                        command.NumericValue.Value <= 0 ||
                        command.FlightClass.HasValue ||
                        command.TrainClass.HasValue)
                    {
                        throw new ArgumentException(
                            "Budget policies require a positive numeric value and no travel class.");
                    }

                    break;

                case TravelPolicyType.AllowedFlightClass:

                    if (!command.FlightClass.HasValue ||
                        !Enum.IsDefined(typeof(FlightClass), command.FlightClass.Value) ||
                        command.NumericValue.HasValue ||
                        command.TrainClass.HasValue)
                    {
                        throw new ArgumentException(
                            "Flight policies require a valid flight class and no other policy values.");
                    }

                    break;

                case TravelPolicyType.AllowedTrainClass:

                    if (!command.TrainClass.HasValue ||
                        !Enum.IsDefined(typeof(TrainClass), command.TrainClass.Value) ||
                        command.NumericValue.HasValue ||
                        command.FlightClass.HasValue)
                    {
                        throw new ArgumentException(
                            "Train policies require a valid train class and no other policy values.");
                    }

                    break;
            }
        }


        private async Task ValidateGradeAsync(int? gradeId)
        {
            if (gradeId.HasValue &&
                !await _employeeRepository.GradeExistsAsync(gradeId.Value))
            {
                throw new ArgumentException("Selected employee grade does not exist.");
            }
        }


        public async Task<List<TravelPolicy>> GetAllTravelPoliciesAsync()
        {
            return await _travelPolicyRepository.GetAllTravelPoliciesAsync();
        }

        public async Task<TravelPolicy?> GetTravelPolicyByIdAsync(int policyId)
        {
            return await _travelPolicyRepository
                .GetTravelPolicyByIdAsync(policyId);
        }

        private async Task ValidateBudgetPolicyOverlapAsync(
            CreateTravelPolicyCommand command,
               int? excludePolicyId = null)
        {
            if (command.PolicyType != TravelPolicyType.MaxEstimatedCost)
                return;

            var hasOverlap = await _travelPolicyRepository
                .HasOverlappingBudgetPolicyAsync(
                    command.GradeId,
                    command.EffectiveFromUtc,
                    command.EffectiveToUtc,
                    excludePolicyId);

            if (hasOverlap)
            {
                throw new InvalidOperationException(
                    "An active budget policy already exists for this grade during the selected effective period.");
            }
        }

        public async Task<TravelPolicy?> UpdateTravelPolicyAsync(
    int policyId,
    UpdateTravelPolicyCommand command)
        {
            var travelPolicy = await _travelPolicyRepository
                .GetTravelPolicyForUpdateAsync(policyId);

            if (travelPolicy == null)
                return null;

            if (await _travelPolicyRepository.HasRecordedViolationsAsync(policyId))
            {
                throw new InvalidOperationException(
                    "A policy with recorded violations cannot be modified. Create a replacement policy instead.");
            }

            var createCommand = new CreateTravelPolicyCommand
            {
                Name = command.Name,
                PolicyType = command.PolicyType,
                NumericValue = command.NumericValue,
                FlightClass = command.FlightClass,
                TrainClass = command.TrainClass,
                Description = command.Description,
                GradeId = command.GradeId,
                EffectiveFromUtc = command.EffectiveFromUtc,
                EffectiveToUtc = command.EffectiveToUtc
            };

            NormalizeCommand(createCommand);

            ValidatePolicyDetails(createCommand);

            await ValidateGradeAsync(createCommand.GradeId);

            await ValidateBudgetPolicyOverlapAsync(
                createCommand,
                policyId);

            travelPolicy.Name = createCommand.Name;
            travelPolicy.PolicyType = createCommand.PolicyType;
            travelPolicy.NumericValue = createCommand.NumericValue;
            travelPolicy.FlightClass = createCommand.FlightClass;
            travelPolicy.TrainClass = createCommand.TrainClass;
            travelPolicy.Description = createCommand.Description;
            travelPolicy.GradeId = createCommand.GradeId;
            travelPolicy.EffectiveFromUtc = createCommand.EffectiveFromUtc;
            travelPolicy.EffectiveToUtc = createCommand.EffectiveToUtc;

            await _travelPolicyRepository.SaveTravelPolicyChangesAsync();

            return await _travelPolicyRepository
                .GetTravelPolicyByIdAsync(policyId);
        }


        public async Task<TravelPolicy?> UpdateTravelPolicyStatusAsync(

            int policyId,
            bool isActive)
        {
            var travelPolicy = await _travelPolicyRepository
                .GetTravelPolicyForUpdateAsync(policyId);

            if (travelPolicy == null)
                return null;

            if (travelPolicy.IsActive == isActive)
                return await _travelPolicyRepository
                    .GetTravelPolicyByIdAsync(policyId);

            if (isActive &&
                travelPolicy.PolicyType == TravelPolicyType.MaxEstimatedCost)
            {
                var hasOverlap = await _travelPolicyRepository
                    .HasOverlappingBudgetPolicyAsync(
                        travelPolicy.GradeId,
                        travelPolicy.EffectiveFromUtc,
                        travelPolicy.EffectiveToUtc,
                        policyId);

                if (hasOverlap)
                {
                    throw new InvalidOperationException(
                        "Another active budget policy already exists for this grade during the selected effective period.");
                }
            }

            travelPolicy.IsActive = isActive;

            await _travelPolicyRepository.SaveTravelPolicyChangesAsync();

            return await _travelPolicyRepository
                .GetTravelPolicyByIdAsync(policyId);
        }

    }
}