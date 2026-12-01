using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TMS.Api.DTOs.TravelPolicies;
using TMS.Business.Entities;
using TMS.Business.Interfaces.Services;
using TMS.Business.Models.TravelPolicies;

namespace TMS.Api.Controllers
{
    [Authorize(Roles = "Admin")]
    [Route("api/admin/travel-policies")]
    [ApiController]
    public class TravelPoliciesController : ControllerBase
    {
        private readonly ITravelPolicyManagementService _travelPolicyService;

        public TravelPoliciesController(
            ITravelPolicyManagementService travelPolicyService)
        {
            _travelPolicyService = travelPolicyService;
        }

        //POST /api/admin/travel-policies
        [HttpPost]
        public async Task<ActionResult<TravelPolicyResponseDto>> CreateTravelPolicy(
            [FromBody] CreateTravelPolicyRequestDto request)
        {
            var command = MapToCreateCommand(request);

            var policy = await _travelPolicyService
                .CreateTravelPolicyAsync(command);

            var response = MapToResponse(policy);

            return CreatedAtAction(
                nameof(GetTravelPolicyById),
                new { id = response.Id },
                response);
        }

        //GET /api/admin/travel-policies
        [HttpGet]
        public async Task<ActionResult<List<TravelPolicyResponseDto>>> GetAllTravelPolicies()
        {
            var policies = await _travelPolicyService.GetAllTravelPoliciesAsync();

            var response = policies.Select(MapToResponse).ToList();

            return Ok(response);
        }

        //GET /api/admin/travel-policies/{id}
        [HttpGet("{id:int}")]
        public async Task<ActionResult<TravelPolicyResponseDto>> GetTravelPolicyById(
            int id)
        {
            var policy = await _travelPolicyService.GetTravelPolicyByIdAsync(id);

            if (policy == null)
                return NotFound($"Travel policy with ID {id} not found.");

            return Ok(MapToResponse(policy));
        }


        //PUT /api/admin/travel-policies/{id}
        [HttpPut("{id:int}")]
        public async Task<ActionResult<TravelPolicyResponseDto>> UpdateTravelPolicy(
            int id,
            [FromBody] UpdateTravelPolicyRequestDto request)
        {
            var command = MapToUpdateCommand(request);

            var policy = await _travelPolicyService
                .UpdateTravelPolicyAsync(id, command);

            if (policy == null)
                return NotFound($"Travel policy with ID {id} not found.");

            return Ok(MapToResponse(policy));
        }


        //PATCH /api/admin/travel-policies/{id}/status
        [HttpPatch("{id:int}/status")]
        public async Task<ActionResult<TravelPolicyResponseDto>> UpdateTravelPolicyStatus(
            int id,
            [FromBody] UpdateTravelPolicyStatusRequestDto request)
        {
            var policy = await _travelPolicyService
                .UpdateTravelPolicyStatusAsync(id, request.IsActive);

            if (policy == null)
                return NotFound($"Travel policy with ID {id} not found.");

            return Ok(MapToResponse(policy));
        }

        private static CreateTravelPolicyCommand MapToCreateCommand(
            CreateTravelPolicyRequestDto request)
        {
            return new CreateTravelPolicyCommand
            {
                Name = request.Name,
                PolicyType = request.PolicyType,
                NumericValue = request.NumericValue,
                FlightClass = request.FlightClass,
                TrainClass = request.TrainClass,
                Description = request.Description,
                GradeId = request.GradeId,
                EffectiveFromUtc = request.EffectiveFromUtc,
                EffectiveToUtc = request.EffectiveToUtc
            };
        }

        private static UpdateTravelPolicyCommand MapToUpdateCommand(
            UpdateTravelPolicyRequestDto request)
        {
            return new UpdateTravelPolicyCommand
            {
                Name = request.Name,
                PolicyType = request.PolicyType,
                NumericValue = request.NumericValue,
                FlightClass = request.FlightClass,
                TrainClass = request.TrainClass,
                Description = request.Description,
                GradeId = request.GradeId,
                EffectiveFromUtc = request.EffectiveFromUtc,
                EffectiveToUtc = request.EffectiveToUtc
            };
        }

        private static TravelPolicyResponseDto MapToResponse(
            TravelPolicy policy)
        {
            return new TravelPolicyResponseDto
            {
                Id = policy.Id,
                Name = policy.Name,
                PolicyType = policy.PolicyType,
                NumericValue = policy.NumericValue,
                FlightClass = policy.FlightClass,
                TrainClass = policy.TrainClass,
                Description = policy.Description,
                GradeId = policy.GradeId,
                GradeName = policy.Grade?.GradeName,
                IsActive = policy.IsActive,
                EffectiveFromUtc = policy.EffectiveFromUtc,
                EffectiveToUtc = policy.EffectiveToUtc
            };
        }
    }
}