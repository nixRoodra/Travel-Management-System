using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TMS.Api.DTOs.TravelActivities;
using TMS.Api.Helpers;
using TMS.Business.Interfaces.Services;
using TMS.Business.Models.TravelActivities;

namespace TMS.Api.Controllers;

[ApiController]
[Route("api")]
[Authorize(Roles = "Employee,Manager")]
public class TravelActivitiesController : ControllerBase
{
    private readonly ITravelActivityService _travelActivityService;
    private readonly IMapper _mapper;

    public TravelActivitiesController(
        ITravelActivityService travelActivityService,
        IMapper mapper)
    {
        _travelActivityService = travelActivityService;
        _mapper = mapper;
    }

    [HttpGet("trips/{travelRequestId:int}/activities")]
    public async Task<IActionResult> GetTravelActivities(int travelRequestId)
    {
        var employeeId = CurrentUserHelper.GetEmployeeId(User);

        var activities = await _travelActivityService
            .GetTravelActivitiesForRequestAsync(travelRequestId, employeeId);

        return Ok(_mapper.Map<List<TravelActivityResponseDto>>(activities));
    }

    [HttpGet("activities/{activityId:int}")]
    public async Task<IActionResult> GetTravelActivity(int activityId)
    {
        var employeeId = CurrentUserHelper.GetEmployeeId(User);

        var activity = await _travelActivityService
            .GetTravelActivityByIdAsync(activityId, employeeId);

        if (activity is null)
            return NotFound();

        return Ok(_mapper.Map<TravelActivityResponseDto>(activity));
    }

    [HttpPost("trips/{travelRequestId:int}/activities")]
    public async Task<IActionResult> CreateTravelActivity(
        int travelRequestId,
        [FromBody] CreateTravelActivityRequestDto request)
    {
        var employeeId = CurrentUserHelper.GetEmployeeId(User);

        var command = _mapper.Map<CreateTravelActivityCommand>(request);
        command.EmployeeId = employeeId;

        var activity = await _travelActivityService
            .CreateTravelActivityAsync(travelRequestId, command);

        var response = _mapper.Map<TravelActivityResponseDto>(activity);

        return CreatedAtAction(
            nameof(GetTravelActivity),
            new { activityId = activity.Id },
            response);
    }

    [HttpPut("activities/{activityId:int}")]
    public async Task<IActionResult> UpdateTravelActivity(
        int activityId,
        [FromBody] CreateTravelActivityRequestDto request)
    {
        var employeeId = CurrentUserHelper.GetEmployeeId(User);

        var command = _mapper.Map<CreateTravelActivityCommand>(request);
        command.EmployeeId = employeeId;

        var activity = await _travelActivityService
            .UpdateTravelActivityAsync(activityId, command);

        if (activity is null)
            return NotFound();

        return Ok(_mapper.Map<TravelActivityResponseDto>(activity));
    }

    [HttpDelete("activities/{activityId:int}")]
    public async Task<IActionResult> DeleteTravelActivity(int activityId)
    {
        var employeeId = CurrentUserHelper.GetEmployeeId(User);

        var deleted = await _travelActivityService
            .DeleteTravelActivityAsync(activityId, employeeId);

        if (!deleted)
            return NotFound();

        return NoContent();
    }
}